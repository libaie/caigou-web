// ============================================================
// 采购助手 Chrome 扩展 —— Background Service Worker (MV3)
// 核心引擎：Debugger (CDP) 宿主注入采集架构
// ============================================================

// ==========================================
// 1. 全局配置与状态
// ==========================================
const SAAS_WEB_URL = "http://8.152.160.105:8585/";

// 平台配置缓存
const PLATFORM_CONFIG = new Map();
// 域名 → platformId 映射 (token-monitor 用)
const DOMAIN_PLATFORM_MAP = new Map();
// CloneUI 前端的 Tab ID 集合
const FRONTEND_TAB_IDS = new Set();

// 🔥 宿主标签页管理器
// 每个平台一个 Tab，key = platformCode
const HOST_TABS = new Map();
// 并发锁：防止同一平台同时创建多个 Tab
const HOST_TAB_LOCKS = new Map();  // platformCode → Promise

/**
 * 获取或创建平台的宿主 Tab（每个平台只维护一个 Tab）
 * 带并发锁，防止竞态条件导致同平台多开 Tab
 */
async function getOrCreateHostTab(platformCode, homeUrl) {
    // 🔒 如果该平台正在创建 Tab，等待它完成
    if (HOST_TAB_LOCKS.has(platformCode)) {
        console.log(`[宿主] 平台 ${platformCode} 正在创建中，等待...`);
        await HOST_TAB_LOCKS.get(platformCode);
        // 等待完成后，检查是否已创建成功
        const waitedTabId = HOST_TABS.get(platformCode);
        if (waitedTabId) {
            try {
                const tab = await chrome.tabs.get(waitedTabId);
                if (tab) return waitedTabId;
            } catch (e) { /* tab 已关闭，继续创建 */ }
        }
    }

    // 检查是否已有有效的宿主 Tab
    let tabId = HOST_TABS.get(platformCode);
    if (tabId) {
        try {
            const tab = await chrome.tabs.get(tabId);
            if (tab) {
                const host = new URL(homeUrl).hostname;
                if (tab.url && tab.url.includes(host)) {
                    return tabId;
                }
                // Tab 在但 URL 不对，重新导航
                console.log(`[宿主] 平台 ${platformCode} Tab ${tabId} URL不对，重新导航到 ${homeUrl}`);
                await chrome.tabs.update(tabId, { url: homeUrl });
                await new Promise(r => setTimeout(r, 2500));
                return tabId;
            }
        } catch (e) {
            HOST_TABS.delete(platformCode);
        }
    }

    // 🔒 加锁，开始创建
    let resolveLock;
    const lockPromise = new Promise(resolve => { resolveLock = resolve; });
    HOST_TAB_LOCKS.set(platformCode, lockPromise);

    try {
        // 先查浏览器里有没有已打开的同域名 Tab
        const targetHost = new URL(homeUrl).hostname;
        const existingTabs = await chrome.tabs.query({ url: `*://${targetHost}/*` });
        if (existingTabs.length > 0) {
            // 优先选一个没被其他平台占用的 Tab
            const usedTabIds = new Set(HOST_TABS.values());
            const reuseTab = existingTabs.find(t => !usedTabIds.has(t.id)) || existingTabs[0];
            HOST_TABS.set(platformCode, reuseTab.id);
            console.log(`[宿主] ✅ 平台 ${platformCode} 复用已有Tab ${reuseTab.id} (${reuseTab.url})`);
            return reuseTab.id;
        }

        // 真的没有，创建一个
        console.log(`[宿主] 平台 ${platformCode} 首次创建宿主Tab...`);
        const newTab = await chrome.tabs.create({ url: homeUrl, active: false, pinned: true });
        HOST_TABS.set(platformCode, newTab.id);
        await new Promise(r => setTimeout(r, 2500));
        return newTab.id;
    } finally {
        // 🔓 解锁
        HOST_TAB_LOCKS.delete(platformCode);
        resolveLock();
    }
}



// ==========================================
// 2. 扩展图标与 Tab 生命周期
// ==========================================
chrome.action.onClicked.addListener(() => {
    chrome.tabs.query({}, (tabs) => {
        const cloneTab = (tabs || []).find(t => t.url && (
            t.url.includes('localhost:5173') ||
            t.url.includes('cg.sutk.dpdns.org') ||
            t.url.includes('.helpbuy.com.cn')
        ));
        if (cloneTab) {
            chrome.tabs.update(cloneTab.id, { active: true });
            chrome.windows.update(cloneTab.windowId, { focused: true });
        } else {
            chrome.tabs.create({ url: SAAS_WEB_URL });
        }
    });
});

chrome.tabs.onRemoved.addListener((tabId) => {
    FRONTEND_TAB_IDS.delete(tabId);
    // 清理宿主 Tab
    for (let [platformId, hostTabId] of HOST_TABS.entries()) {
        if (hostTabId === tabId) {
            HOST_TABS.delete(platformId);
            console.log(`[宿主] 平台 ${platformId} 的Tab ${tabId} 已关闭，下次采集会重建`);
        }
    }
});

function notifyFrontend(message) {
    if (FRONTEND_TAB_IDS.size > 0) {
        FRONTEND_TAB_IDS.forEach(tabId => {
            chrome.tabs.sendMessage(tabId, message).catch(() => {
                FRONTEND_TAB_IDS.delete(tabId);
            });
        });
        return;
    }
    // Fallback
    chrome.tabs.query({ windowType: "normal" }, (tabs) => {
        (tabs || []).forEach(tab => {
            if (tab.url && (tab.url.includes('localhost:5173') || tab.url.includes('cg.sutk.dpdns.org') || tab.url.includes('.helpbuy.com.cn'))) {
                chrome.tabs.sendMessage(tab.id, message).catch(() => { });
            }
        });
    });
}

// ==========================================
// 3. 消息路由（核心入口）
// ==========================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (sender.tab && message.source === "WEB_DASHBOARD") {
        FRONTEND_TAB_IDS.add(sender.tab.id);
    }

    switch (message.action) {
        case "CHECK_ALL_STATUS":
            handleCheckStatus(sendResponse);
            return true;
        case "VERIFY_LOGIN_STATUS":
            handleVerifyLogin(message.platform, sendResponse);
            return true;
        case "OPEN_LOGIN_TAB":
            handleOpenLoginTab(message, sendResponse);
            return true;
        case "TOKEN_OBTAINED":
            handleTokenObtained(message, sender, sendResponse);
            return true;
        case "CLEAR_TOKEN":
            handleClearToken(message, sendResponse);
            return true;
        case "FETCH_DATA":
            handleFetchData(message, sendResponse);
            return true;
        case "BATCH_FETCH":
            handleScrapeStart(message, sendResponse);
            return true;
        case "APPEND_FETCH":
            handleAppendFetch(message, sendResponse);
            return true;
        case "GET_PLATFORM_CONFIG_BY_DOMAIN":
            handleGetPlatformConfigByDomain(message.domain, sendResponse);
            return true;
    }
});

// ==========================================
// 4. 登录与 Token 管理模块 (保留你的原有逻辑)
// ==========================================
async function handleCheckStatus(sendResponse) {
    const items = await chrome.storage.local.get(null);
    const status = {};
    for (const key of Object.keys(items)) {
        if (key.startsWith('token_')) status[key.replace('token_', '')] = true;
    }
    sendResponse(status);
}

async function handleVerifyLogin(platform, sendResponse) {
    const items = await chrome.storage.local.get(`token_${platform}`);
    sendResponse({ platform, isLoggedIn: !!items[`token_${platform}`] });
}

async function handleGetPlatformConfigByDomain(domain, sendResponse) {
    let platformId = DOMAIN_PLATFORM_MAP.get(domain);
    if (platformId) {
        const config = PLATFORM_CONFIG.get(platformId);
        if (config) {
            sendResponse({ config: { platformId, tokenKey: config.tokenKey, tokenStorageType: config.tokenStorageType } });
            return;
        }
    }
    const items = await chrome.storage.local.get(`domain_platform_${domain}`);
    const stored = items[`domain_platform_${domain}`];
    if (stored) {
        sendResponse({ config: stored });
        return;
    }
    sendResponse({ config: null });
}

async function handleOpenLoginTab(message, sendResponse) {
    const { platformId, platformName, loginUrl, homeUrl, apiUrl, buildBody, normalize, tokenKey, tokenStorageType, tokenDomain } = message;
    const config = {
        id: platformId, name: platformName || platformId, loginUrl, homeUrl: homeUrl || loginUrl.replace('/login', '/'),
        apiUrl, buildBody, normalize, tokenKey: tokenKey || '', tokenStorageType: tokenStorageType || 'cookie', tokenDomain: tokenDomain || ''
    };
    PLATFORM_CONFIG.set(platformId, config);
    chrome.storage.local.set({ [`platform_config_${platformId}`]: config });

    if (tokenDomain) {
        DOMAIN_PLATFORM_MAP.set(tokenDomain, platformId);
        chrome.storage.local.set({ [`domain_platform_${tokenDomain}`]: { platformId, tokenKey, tokenStorageType } });
    }
    try {
        const loginDomain = new URL(loginUrl).hostname;
        if (loginDomain && !DOMAIN_PLATFORM_MAP.has(loginDomain)) {
            DOMAIN_PLATFORM_MAP.set(loginDomain, platformId);
            chrome.storage.local.set({ [`domain_platform_${loginDomain}`]: { platformId, tokenKey, tokenStorageType } });
        }
    } catch (e) { }

    chrome.windows.create({ url: loginUrl, type: "popup", width: 1200, height: 800, focused: true }, (win) => {
        console.log(`[登录] 🔐 平台 ${platformId} 登录窗口已打开`);
        sendResponse({ success: true, windowId: win?.id });
    });
}

async function handleTokenObtained(message, sender, sendResponse) {
    const { platform, token } = message;
    let config = PLATFORM_CONFIG.get(platform) || (await chrome.storage.local.get(`platform_config_${platform}`))[`platform_config_${platform}`];
    if (!config) return sendResponse({ success: false, error: "平台配置未找到" });

    // await chrome.storage.local.set({ [`token_${platform}`]: token });
    console.log(`[Token] ✅ 平台 ${platform} Token 已保存`);

    // 🔥 这里去掉了原有的 ensureOffscreen，不需要创建隐藏网页了
    
    notifyFrontend({ action: "PLATFORM_READY", platform, platformId: platform, platformName: config.name, token: token });
    sendResponse({ success: true, token });
}

async function handleClearToken(message, sendResponse) {
    await chrome.storage.local.remove(`token_${message.platformId}`);
    const rawDomain = message.tokenDomain.replace(/^https?:\/\//, '');
    const validOrigins = [`http://${rawDomain}`, `https://${rawDomain}`];

    chrome.browsingData.remove({ "origins": validOrigins }, {
        cacheStorage: true, cookies: true, fileSystems: true, indexedDB: true, localStorage: true, serviceWorkers: true, webSQL: true
    }, () => {
        console.log(`[清理] 🗑️ 平台 ${message.platformId} 本地数据已彻底清除`);
    });

    notifyFrontend({ action: "PLATFORM_DISCONNECTED", platformId: message.platformId });
    sendResponse({ success: true });
}

// =========================================
// 🎯 CDP 核心执行引擎
// =========================================

// 挂载调试器并执行页面内脚本
async function executeViaDebugger(tabId, expression) {
    const target = { tabId };
    try {
        await chrome.debugger.attach(target, "1.3");
        
        const response = await chrome.debugger.sendCommand(target, "Runtime.evaluate", {
            expression: expression,
            returnByValue: true, 
            awaitPromise: true 
        });

        if (response.exceptionDetails) {
            throw new Error(response.exceptionDetails.exception?.description || "目标页面内脚本执行异常");
        }
        return response.result.value;
    } finally {
        // 执行完立刻卸载，黄条瞬间消失
        try { await chrome.debugger.detach(target); } catch (e) {}
    }
}



// ==========================================
// 🎯 CDP 核心执行引擎：通过调试器将代码打入目标 Tab 执行
// ==========================================
/**
 * @param {number} tabId - 目标宿主(肉鸡)标签页的 ID
 * @param {string} expression - 要注入执行的 JS 代码字符串
 * @returns {any} 返回注入代码执行后的结果
 */
async function callCdpFetch(tabId, expression) {
    const target = { tabId: tabId };
    
    try {
        // 1. 挂载调试器 (此时该 Tab 顶部会出现黄条提示)
        await chrome.debugger.attach(target, "1.3");
        
        // 2. 召唤 Runtime.evaluate 指令执行代码
        const response = await chrome.debugger.sendCommand(
            target, 
            "Runtime.evaluate", 
            {
                expression: expression,
                returnByValue: true, // 💎 核心参数 1：要求直接把 JSON 结果传回来，而不是给一个内存指针
                awaitPromise: true   // 💎 核心参数 2：如果代码里有 await fetch，必须等它彻底请求完才返回
            }
        );

        // 3. 拦截页面内脚本执行抛出的代码级异常 (如语法错误、网络断开等)
        if (response.exceptionDetails) {
            console.error("[CDP] 注入脚本执行崩溃:", response.exceptionDetails);
            throw new Error(response.exceptionDetails.exception?.description || "目标页面内脚本执行异常");
        }

        // 4. 成功拿到 fetch 返回的数据
        return response.result.value;

    } finally {
        // 5. 阅后即焚：无论成功还是抛出异常，必须火速卸载调试器！
        // 这是极其关键的一步：不仅能让顶部的黄条瞬间消失，还能防止当前 Tab 被永久锁死
        try { 
            await chrome.debugger.detach(target); 
        } catch (e) {
            // detach 失败通常是因为 Tab 在执行期间被用户手动关掉了，忽略即可
            console.warn(`[CDP] Tab ${tabId} detach 失败 (可能已被关闭)`);
        }
    }
}


// 任务分发器
async function handleScrapeStart(message, sendResponse) {
    const { taskId, platforms, taskData, apiCode = "search" } = message; 

    const results = [];
    const promises = platforms.map(async (platformConfig) => {
        // console.log(platformConfig)
        const platformCode = platformConfig.platformCode || platformConfig.pId; 
        try {
            console.log(`⏳ [${platformCode}] 开始执行 [${apiCode}] 任务...`);
            // 1. 查找匹配的 API 配置
            const apiConfig = platformConfig.apis.find(api => api.apiCode === apiCode);
            if (!apiConfig) throw new Error(`缺少 [${apiCode}] 接口配置`);
            // 调用底层执行引擎
            const rawData = await performScrape(platformConfig, taskData, apiConfig);
            
            const result = { 
                platformCode: platformCode, 
                platformName: platformConfig.platformName || platformCode,
                apiCode: apiCode,
                platformId: platformConfig.pId,
                dataEncrypt: apiConfig?.dataEncrypt || 0,
                success: true, 
                data: rawData // 批量结果数组
            };
            results.push(result);
            // 实时通知前端单个平台完成
            notifyFrontend({ action: "PLATFORM_RESULT", taskId, ...result });
        } catch (err) {
            console.error(`❌ [${platformCode}] 执行失败:`, err);
            const result = { 
                platformCode: platformCode, 
                platformName: platformConfig.platformName || platformCode,
                apiCode: apiCode,
                platformId: platformConfig.pId,
                success: false, 
                dataEncrypt: apiConfig?.dataEncrypt || 0,
                error: err.message || String(err)
            };
            results.push(result);
            notifyFrontend({ action: "PLATFORM_RESULT", taskId, ...result });
        }
    });

    // 等待所有平台执行完毕
    await Promise.allSettled(promises);
    console.log("✅ [引擎结束] 所有平台任务处理完毕");
    notifyFrontend({ action: "TASK_COMPLETE", taskId, successCount: results.filter(r => r.success).length });
    sendResponse({ success: true, results });
}

// 单个平台采集调度
async function performScrape(platformConfig, taskData, apiConfig) {
    const platformCode = platformConfig.platformCode || String(platformConfig.pId);

    // 用 API 地址的域名作为宿主 Tab 的 URL，避免跨域问题
    // 如: API 在 api.ysbang.cn，Tab 也开在 api.ysbang.cn
    let homeUrl;
    let apiUrlHost;
    try {
        apiUrlHost = new URL(apiConfig.apiUrl).hostname;
        homeUrl = `https://${apiUrlHost}/`;
    } catch (e) {
        apiUrlHost = platformConfig.tokenDomain;
        homeUrl = platformConfig.platformHomeUrl || `https://${apiUrlHost}`;
    }

    // key = platformCode + API域名，同平台不同域名用不同 Tab
    const hostKey = `${platformCode}:${apiUrlHost}`;
    let debuggerAttached = false;

    // 获取或创建宿主 Tab（同平台同域名共用一个 Tab，带并发锁）
    const tabId = await getOrCreateHostTab(hostKey, homeUrl);

    try {
        let token = platformConfig.token || '';
        console.log(`[执行] 平台=${platformCode} hostKey=${hostKey} tabId=${tabId} token=${token ? '有' : '无'} useSign=${apiConfig.usePageSign || 0}`);

        // 挂载调试器
        await chrome.debugger.attach({ tabId }, "1.3");
        debuggerAttached = true;

        // 动态批量执行（根据配置选择采集引擎）
        if (apiConfig.usePageSign === 1) {
            console.log(`[智能采集] 平台 ${platformCode} 使用签名模式`);
            return await executeDynamicApiBatchWithSign(tabId, apiConfig, taskData, token);
        } else {
            return await executeDynamicApiBatch(tabId, apiConfig, taskData, token);
        }
    } finally {
        if (debuggerAttached) {
            await chrome.debugger.detach({ tabId }).catch(() => {});
        }
        // Tab 不关闭，留在 HOST_TABS 等下次复用
    }
}

// 💥 CDP 网页沙箱批量执行引擎（支持分页）
async function executeDynamicApiBatch(tabId, apiConfig, taskData, token) {
    // 分页配置
    const pageField = apiConfig.pageField || 'page';
    const pageSizeField = apiConfig.pageSizeField || 'pageSize';
    const defaultPageSize = apiConfig.defaultPageSize || 20;
    const maxPages = apiConfig.maxPages || 5;
    const concurrency = apiConfig.concurrency || 3; // 关键词并发度
    
    const expression = `(async () => {
        try {
            const currentToken = ${JSON.stringify(token)};
            const rawTaskData = ${JSON.stringify(taskData)};
            
            let tasks = Array.isArray(rawTaskData) ? rawTaskData : (rawTaskData ? [rawTaskData] : [null]);
            if (tasks.length === 0) tasks = [null]; 

            const buildBodyStr = ${JSON.stringify(apiConfig.buildBody || "")};
            let buildBodyFn = null;
            if (buildBodyStr) {
                const cleanStr = buildBodyStr.trim().replace(/(^"|\\"$)/g, '');
                try {
                    buildBodyFn = eval("(" + cleanStr + ")");
                } catch (e) {
                    buildBodyFn = function(kw, page, size) {
                        try { return eval("(" + cleanStr + ")")(kw, page, size); }
                        catch(e2) { return eval(cleanStr); }
                    };
                }
            }

            const apiUrl = "${apiConfig.apiUrl}";
            const method = "${apiConfig.apiMethod || 'POST'}";
            const pageField = "${pageField}";
            const pageSizeField = "${pageSizeField}";
            const defaultPageSize = ${defaultPageSize};
            const maxPages = ${maxPages};
            const CONCURRENCY = ${concurrency};

            async function funFetch(requestBody) {
                const fetchOptions = {
                    method: method,
                    headers: {
                        "Content-Type": "${apiConfig.contentType || 'application/json'}",
                        "Accept": "application/json"
                    },
                    credentials: "include"
                };
                if (method.toUpperCase() === "POST" && requestBody) {
                    fetchOptions.body = typeof requestBody === 'string' ? requestBody : JSON.stringify(requestBody);
                }
                console.log('[采集] 📡 请求:', method, apiUrl);
                const res = await fetch(apiUrl, fetchOptions);
                console.log('[采集] 📥 响应:', res.status, res.statusText);
                if (!res.ok) {
                    const errBody = await res.text().catch(() => '');
                    console.error('[采集] ❌ 响应错误体:', errBody.substring(0, 200));
                    throw new Error("HTTP 请求异常: " + res.status + ' ' + res.statusText);
                }
                return await ${apiConfig.responseType === 'json' ? 'res.json()' : 'res.text()'};
            }

            // 单个关键词的分页采集
            async function scrapeOneParam(param) {
                const paramResults = [];
                for (let page = 1; page <= maxPages; page++) {
                    let requestBody = null;
                    if (buildBodyFn) {
                        try {
                            requestBody = buildBodyFn({ param: param, token: currentToken, page: page });
                        } catch (e) {
                            requestBody = buildBodyFn(param, page, defaultPageSize);
                        }
                        if (requestBody && typeof requestBody === 'object') {
                            if (!requestBody[pageField]) requestBody[pageField] = page;
                            if (!requestBody[pageSizeField]) requestBody[pageSizeField] = defaultPageSize;
                        }
                    }
                    
                    const responseData = await funFetch(requestBody);
                    paramResults.push({ param: param, page: page, response: responseData });
                    
                    if (responseData && responseData.data) {
                        const items = responseData.data.wholesales || responseData.data.list || responseData.data.items || responseData.data.products || [];
                        if (items.length < defaultPageSize) break;
                    }
                    if (page < maxPages) await new Promise(r => setTimeout(r, 300));
                }
                return paramResults;
            }

            // 🔥 并发控制：最多 CONCURRENCY 个关键词同时采集
            async function promiseAllWithLimit(items, fn, limit) {
                const results = [];
                let index = 0;
                async function worker() {
                    while (index < items.length) {
                        const i = index++;
                        const r = await fn(items[i]);
                        results.push(...r);
                    }
                }
                await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
                return results;
            }

            const results = await promiseAllWithLimit(tasks, scrapeOneParam, CONCURRENCY);
            return { success: true, data: results };
        } catch (err) {
            return { success: false, error: err.toString() };
        }
    })()`;

    // 发送指令到目标页面执行
    const response = await chrome.debugger.sendCommand({ tabId }, "Runtime.evaluate", {
        expression: expression,
        awaitPromise: true, 
        returnByValue: true 
    });

    const result = response?.result?.value;
    if (!result) {
        console.error('[CDP] 网页沙箱无返回值, response:', JSON.stringify(response).substring(0, 500));
        throw new Error("网页沙箱执行失败 (可能是页面尚未加载完成)");
    }
    if (!result.success) {
        console.error('[CDP] 网页沙箱执行报错:', result.error);
        throw new Error("网页内执行报错: " + result.error);
    }

    return result.data; 
}

// ==========================================
// 🔐 支持页面签名的采集引擎（适配 ybm 等平台）- 支持分页+并发
// ==========================================
async function executeDynamicApiBatchWithSign(tabId, apiConfig, taskData, token) {
    const signScript = apiConfig.signScript || "";
    
    // 分页配置
    const pageField = apiConfig.pageField || 'page';
    const pageSizeField = apiConfig.pageSizeField || 'pageSize';
    const defaultPageSize = apiConfig.defaultPageSize || 20;
    const maxPages = apiConfig.maxPages || 5;
    const concurrency = apiConfig.concurrency || 3;
    
    const expression = `(async () => {
        try {
            // 🔐 第一步：注入签名脚本
            const signScriptContent = ${JSON.stringify(signScript)};
            console.log('[签名采集] 签名脚本长度:', signScriptContent ? signScriptContent.length : 0);
            if (signScriptContent) {
                try {
                    eval(signScriptContent);
                    console.log('[签名采集] 签名脚本注入成功, YbmSigner:', typeof globalThis.YbmSigner, 'sign:', typeof globalThis.sign);
                } catch (injectErr) {
                    console.error('[签名采集] ❌ 签名脚本注入失败:', injectErr.message, injectErr.stack);
                }
            } else {
                console.warn('[签名采集] ⚠️ 签名脚本为空，将不带签名发送请求');
            }
            
            const currentToken = ${JSON.stringify(token)};
            const rawTaskData = ${JSON.stringify(taskData)};
            
            let tasks = Array.isArray(rawTaskData) ? rawTaskData : (rawTaskData ? [rawTaskData] : [null]);
            if (tasks.length === 0) tasks = [null]; 

            const buildBodyStr = ${JSON.stringify(apiConfig.buildBody || "")};
            let buildBodyFn = null;
            if (buildBodyStr) {
                const cleanStr = buildBodyStr.trim().replace(/(^"|\\\\\"$)/g, '');
                try {
                    buildBodyFn = eval("(" + cleanStr + ")");
                } catch (e) {
                    buildBodyFn = function(kw, page, size) {
                        try { return eval("(" + cleanStr + ")")(kw, page, size); }
                        catch(e2) { return eval(cleanStr); }
                    };
                }
            }

            const apiUrl = "${apiConfig.apiUrl}";
            const method = "${apiConfig.apiMethod || 'POST'}";
            const pageField = "${pageField}";
            const pageSizeField = "${pageSizeField}";
            const defaultPageSize = ${defaultPageSize};
            const maxPages = ${maxPages};
            const CONCURRENCY = ${concurrency};

            const hasSignFunction = typeof sign === 'function';
            console.log('[签名采集] sign 函数可用:', hasSignFunction);

            async function funFetch(requestBody, signUrl) {
                const headers = {
                    "Content-Type": "${apiConfig.contentType || 'application/json'}",
                    "Accept": "application/json"
                };
                
                if (hasSignFunction && signUrl) {
                    try {
                        // 签名 = API URL + 请求体 JSON 拼接后算哈希
                        const signInput = signUrl + (requestBody || '');
                        const signature = sign(signInput);
                        headers['X-Sign'] = signature;
                        console.log('[签名采集] ✅ 签名已附加, signInput:', signInput.substring(0, 80) + '...', '签名:', signature?.substring(0, 20) + '...');
                    } catch (signErr) {
                        console.error('[签名采集] ❌ 签名生成失败:', signErr.message);
                    }
                } else {
                    console.log('[签名采集] ⚠️ 无签名发送, hasSign:', hasSignFunction, 'signUrl:', signUrl);
                }
                
                const fetchOptions = {
                    method: method,
                    headers: headers,
                    credentials: "include"
                };
                
                if (method.toUpperCase() === "POST" && requestBody) {
                    fetchOptions.body = requestBody;
                }
                
                const targetUrl = signUrl || apiUrl;
                console.log('[签名采集] 📡 请求:', method, targetUrl);
                const res = await fetch(targetUrl, fetchOptions);
                console.log('[签名采集] 📥 响应:', res.status, res.statusText);
                if (!res.ok) {
                    const errBody = await res.text().catch(() => '');
                    console.error('[签名采集] ❌ 响应错误体:', errBody.substring(0, 200));
                    throw new Error("HTTP 请求异常: " + res.status + ' ' + res.statusText);
                }
                return await ${apiConfig.responseType === 'json' ? 'res.json()' : 'res.text()'};
            }

            // 单个关键词的分页采集（签名模式）
            async function scrapeOneParam(param) {
                const paramResults = [];
                for (let page = 1; page <= maxPages; page++) {
                    let requestBody = null;
                    let signUrl = apiUrl;
                    
                    if (buildBodyFn) {
                        let buildResult;
                        try {
                            buildResult = buildBodyFn({ param: param, token: currentToken, page: page });
                        } catch (e) {
                            buildResult = buildBodyFn(param, page, defaultPageSize);
                        }
                        
                        if (buildResult && typeof buildResult === 'object' && buildResult.url) {
                            requestBody = buildResult.body;
                            signUrl = buildResult.url;
                        } else {
                            requestBody = buildResult;
                        }
                        if (requestBody && typeof requestBody === 'object' && !requestBody.url) {
                            if (!requestBody[pageField]) requestBody[pageField] = page;
                            if (!requestBody[pageSizeField]) requestBody[pageSizeField] = defaultPageSize;
                        }
                    }
                    
                    const responseData = await funFetch(requestBody, signUrl);
                    paramResults.push({ param: param, page: page, response: responseData });
                    
                    if (responseData && responseData.data) {
                        const items = responseData.data.wholesales || responseData.data.list || responseData.data.items || responseData.data.products || [];
                        if (items.length < defaultPageSize) break;
                    }
                    if (page < maxPages) await new Promise(r => setTimeout(r, 300));
                }
                return paramResults;
            }

            // 🔥 并发控制
            async function promiseAllWithLimit(items, fn, limit) {
                const results = [];
                let index = 0;
                async function worker() {
                    while (index < items.length) {
                        const i = index++;
                        const r = await fn(items[i]);
                        results.push(...r);
                    }
                }
                await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
                return results;
            }

            const results = await promiseAllWithLimit(tasks, scrapeOneParam, CONCURRENCY);
            return { success: true, data: results };
        } catch (err) {
            return { success: false, error: err.toString() };
        }
    })()`;

    const response = await chrome.debugger.sendCommand({ tabId }, "Runtime.evaluate", {
        expression: expression,
        awaitPromise: true, 
        returnByValue: true 
    });

    const result = response?.result?.value;
    if (!result) {
        console.error('[CDP签名] 网页沙箱无返回值, response:', JSON.stringify(response).substring(0, 500));
        throw new Error("网页沙箱执行失败 (可能是页面尚未加载完成)");
    }
    if (!result.success) {
        console.error('[CDP签名] 网页沙箱执行报错:', result.error);
        throw new Error("网页内执行报错: " + result.error);
    }

    return result.data; 
}


// ==========================================
// 📡 单个平台数据采集
// ==========================================
async function handleFetchData(message, sendResponse) {
    try {
        const { platform, keyword, config } = message;
        sendResponse({ success: true, data: await performScrape(platform, keyword, config) });
    } catch (err) {
        sendResponse({ success: false, error: err.message });
    }
}

// 单个平台追加采集
async function handleAppendFetch(message, sendResponse) {
    const { taskId, platform, keyword, config } = message;
    try {
        const items = await performScrape(platform, keyword, config);
        const cfg = config || PLATFORM_CONFIG.get(platform);
        const result = { 
                platform: platform.platformCode, 
                apiCode: apiCode,
                platformId: platform.pId,
                success: true, 
                data: rawData,
                isAppend: true
            };
        notifyFrontend({ action: "PLATFORM_RESULT", taskId, ...result });
        sendResponse({ success: true, items });
    } catch (err) {
        const cfg = config || PLATFORM_CONFIG.get(platform);
        const result = { 
                platform: platform.platformCode, 
                apiCode: apiCode,
                platformId: platform.pId,
                success: false, 
                error: err.message,
                isAppend: true
            };
        notifyFrontend({ action: "PLATFORM_RESULT", taskId, ...result });
        sendResponse({ success: false, error: err.message });
    }
}

// ==========================================
// 8. 启动恢复
// ==========================================
async function restorePlatformTabs() {
    const items = await chrome.storage.local.get(null);
    for (const key of Object.keys(items)) {
        if (key.startsWith('platform_config_')) {
            PLATFORM_CONFIG.set(key.replace('platform_config_', ''), items[key]);
        }
    }
    console.log(`[启动恢复] 🔄 已恢复 ${PLATFORM_CONFIG.size} 个平台配置`);
}

chrome.runtime.onStartup.addListener(restorePlatformTabs);
chrome.runtime.onInstalled.addListener(restorePlatformTabs);

// ==========================================
// 💓 新增：Service Worker 永久唤醒机制
// ==========================================

// 1. 设定一个每 1 分钟触发一次的系统级闹钟
chrome.alarms.create("sw-keepalive-pulse", { periodInMinutes: 1 });

// 2. 监听这个闹钟
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === "sw-keepalive-pulse") {
        // 遍历您维护的宿主标签页
        for (const [platformId, tabId] of HOST_TABS.entries()) {
            if (tabId) {
                try {
                    // 向存活的肉鸡 Tab 注入一个空函数
                    // 目的：强行发生一次 API 交互，重置 Service Worker 的 30 秒死亡倒计时
                    await chrome.scripting.executeScript({
                        target: { tabId: tabId },
                        func: () => {} 
                    });
                } catch (e) {
                    // 如果注入失败，说明这个 Tab 可能被用户关了，可以考虑在这里将其从 HOST_TABS 清除
                    // HOST_TABS.delete(platformId);
                }
            }
        }
    }
});