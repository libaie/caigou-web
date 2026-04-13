// ============================================================
// 采购助手 Chrome 扩展 —— Background Service Worker (MV3)
// 核心引擎：Debugger (CDP) 宿主注入采集架构
// ============================================================

// ==========================================
// 1. 全局配置与状态
// ==========================================
const SAAS_WEB_URL = "http://localhost:5173/";

// 平台配置缓存
const PLATFORM_CONFIG = new Map();
// 域名 → platformId 映射 (token-monitor 用)
const DOMAIN_PLATFORM_MAP = new Map();
// CloneUI 前端的 Tab ID 集合
const FRONTEND_TAB_IDS = new Set();

let globalGhostWindowId = null; // 用于存储唯一的最小化窗口 ID

// 🔥 新增：宿主标签页管理器
// 记录各平台当前作为“采集肉鸡”的 Tab ID { platformId: tabId }
const HOST_TABS = new Map();


// ==========================================
// 多平台 + 平台内多并发的 Tab 连接池
// ==========================================

// 配置每个平台允许的最大并发 Tab 数量 (也就是开几个“分身”)
// 建议：不要设置太大，3~5个最佳，否则瞬间开太多网页用户的电脑会卡死
const MAX_CONCURRENT_TABS_PER_PLATFORM = 1;

/**
 * 平台连接池管理器
 * 格式: {
 * "ysb": { freeTabs: [id1], activeTabs: Set([id2, id3]), taskQueue: [fn1, fn2] }
 * }
 */
const TAB_POOLS = new Map();

// 初始化平台的池子
function getPool(platformId) {
    if (!TAB_POOLS.has(platformId)) {
        TAB_POOLS.set(platformId, {
            freeTabs: [],       // 空闲的工具人 Tab
            activeTabs: new Set(), // 正在干活的工具人 Tab
            taskQueue: []       // 排队等待执行的采集任务
        });
    }
    return TAB_POOLS.get(platformId);
}

async function getOrCreateGhostWindow() {
    // 1. 如果已经有 ID，尝试获取窗口信息确认它还活着
    if (globalGhostWindowId !== null) {
        try {
            const win = await chrome.windows.get(globalGhostWindowId);
            return win.id;
        } catch (e) {
            // 窗口可能被用户手动关闭了，清除 ID 准备重新创建
            globalGhostWindowId = null;
        }
    }

    // 2. 创建一个新的最小化窗口
    const ghostWin = await chrome.windows.create({
        url: "about:blank", // 初始页面为空
        type: "normal",
        // state: "minimized", // 直接最小化，避免闪烁
        width: 0, height: 0, // 极小尺寸，尽量减少资源占用
        focused: false      // 不要抢夺当前焦点
    });

    globalGhostWindowId = ghostWin.id;
    console.log("👻 [幽灵窗口] 已创建单例宿主容器，ID:", globalGhostWindowId);
    return ghostWin.id;
}

/**
 * 核心 1：向连接池申请一个宿主 Tab
 */
async function acquireTab(platformId, homeUrl) {
    const pool = getPool(platformId);

    // 1. 如果有空闲的 Tab，直接拿来用
    while (pool.freeTabs.length > 0) {
        const tabId = pool.freeTabs.pop();
        try {
            // 确保这个 Tab 没被用户手动关掉
            const tab = await chrome.tabs.get(tabId);
            if (tab && tab.url.includes(new URL(homeUrl).hostname)) {
                pool.activeTabs.add(tabId);
                return tabId;
            }
        } catch (e) {
            // Tab 已失效，丢弃，继续找下一个空闲的
        }
    }

    // 2. 如果没有空闲的，且当前干活的 Tab 数量还没达到上限，那就新开一个分身！
    if (pool.activeTabs.size < MAX_CONCURRENT_TABS_PER_PLATFORM) {
        console.log(`[Tab连接池] 平台 ${platformId} 并发扩容，新开第 ${pool.activeTabs.size + 1} 个宿主...`);
        // const ghostWinId = await getOrCreateGhostWindow();
        const newTab = await chrome.tabs.create({ 
            url: homeUrl, active: false,pinned: true 
        });
        pool.activeTabs.add(newTab.id);
        
        // 给新开的网页留出加载时间
        await new Promise(r => setTimeout(r, 2500));
        return newTab.id;
    }

    // 3. 实在没有空闲的，并发也达到上限了，只能排队等别人用完还回来
    console.log(`[Tab连接池] 平台 ${platformId} 满载，任务进入队列等待...`);
    return new Promise(resolve => {
        pool.taskQueue.push(resolve);
    });
}


// ==========================================
// 🛡️ 新增：宿主 Tab 深度保活机制 (防回收 + 防节流)
// ==========================================
async function injectKeepAliveToHostTab(tabId, platformId) {
    try {
        // 1. 物理防线：明确告诉 Chrome 不要把这个 Tab 当作闲置内存清理掉
        await chrome.tabs.update(tabId, { autoDiscardable: false });
        
        // 2. 魔法防线：注入 DOM 刷新脚本，欺骗浏览器此页面正在高频活动
        // 这样可以防止后台 JS 引擎被 Chrome 降速（Throttling）
        await chrome.scripting.executeScript({
            target: { tabId: tabId },
            world: "MAIN",
            func: () => {
                if (window.__extKeepAliveGuard) return; // 防止重复注入
                
                const ghostNode = document.createElement('span');
                ghostNode.id = '__ext_ghost_alive__';
                ghostNode.style.display = 'none'; // 绝对隐形
                document.body.appendChild(ghostNode);

                // 每秒刷新一次 DOM，强制保持活跃
                const timerId = setInterval(() => {
                    ghostNode.textContent = performance.now().toString();
                }, 1000);

                window.__extKeepAliveGuard = { active: true, timer: timerId };
                console.log("👻 [采购助手] 幽灵保活节点已启动");
            }
        });
        console.log(`[保活] ✅ 平台 ${platformId} (Tab: ${tabId}) 深度保活已开启`);
    } catch (err) {
        console.warn(`[保活] ⚠️ 平台 ${platformId} 保活注入失败 (可能页面尚未加载完成):`, err);
    }
}

/**
 * 核心 2：采集完毕，把 Tab 还给连接池
 */
function releaseTab(platformId, tabId) {
    const pool = getPool(platformId);
    if (!pool) return;

    // 当前 Tab 干完活了，从活跃列表移除
    pool.activeTabs.delete(tabId);

    // 看看后面还有没有排队的任务？
    if (pool.taskQueue.length > 0) {
        // 有排队的！直接把这个 Tab 分配给排队的第一个任务，不需要重新打开网页
        const nextTaskResolve = pool.taskQueue.shift();
        pool.activeTabs.add(tabId);
        nextTaskResolve(tabId);
    } else {
        // 没人排队，把 Tab 扔回空闲池，等下一次搜索复用
        pool.freeTabs.push(tabId);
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
    // 清理可能被关闭的宿主 Tab
    for (let [platformId, hostTabId] of HOST_TABS.entries()) {
        if (hostTabId === tabId) HOST_TABS.delete(platformId);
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

// ==========================================
// 🔥 5. 全新核心模块：宿主管理与 CDP 引擎
// ==========================================

// 确保为平台分配一个真实网页作为“肉鸡”
async function ensureHostTab(platformId, homeUrl) {
    let tabId = HOST_TABS.get(platformId);

    if (tabId) {
        try {
            const tab = await chrome.tabs.get(tabId);
            if (tab && tab.url.includes(new URL(homeUrl).hostname)) return tabId;
        } catch (e) {
            HOST_TABS.delete(platformId);
        }
    }

    console.log(`[CDP] 正在为平台 ${platformId} 静默创建宿主标签页...`);
    const newTab = await chrome.tabs.create({ url: homeUrl, active: false, pinned: true });
    HOST_TABS.set(platformId, newTab.id);
    await injectKeepAliveToHostTab(newTab.id, platformId);
    
    // 给网页留2.5秒加载时间，确保全局变量和网络准备就绪
    await new Promise(resolve => setTimeout(resolve, 2500));
    return newTab.id;
}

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
    const { taskId, platforms, taskData, apiType = "search" } = message; 

    const results = [];
    const promises = platforms.map(async (platformConfig) => {
        // console.log(platformConfig)
        const platformCode = platformConfig.platformCode || platformConfig.pId; 
        try {
            console.log(`⏳ [${platformCode}] 开始执行 [${apiType}] 任务...`);
            // 1. 查找匹配的 API 配置
            const apiConfig = platformConfig.apis.find(api => api.apiType === apiType);
            if (!apiConfig) throw new Error(`缺少 [${apiType}] 接口配置`);
            // 调用底层执行引擎
            const rawData = await performScrape(platformConfig, taskData, apiConfig);
            
            const result = { 
                platformCode: platformCode, 
                platformName: platformConfig.platformName || platformCode,
                apiType: apiType,
                platformId: platformConfig.pId,
                dataEncrypt: apiConfig.dataEncrypt || 0,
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
                apiType: apiType,
                platformId: platformConfig.pId,
                success: false, 
                dataEncrypt: apiConfig.dataEncrypt || 0,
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

    // 2. 获取/创建宿主 Tab (复用您原本的 HOST_TABS 逻辑)
    const homeUrl = platformConfig.platformHomeUrl || `https://${platformConfig.tokenDomain}`;

    const tabId = await acquireTab(platformCode, homeUrl); 
    let token = platformConfig.token;
    let debuggerAttached = false;
    try {
        // 3. 挂载调试器
        await chrome.debugger.attach({ tabId }, "1.3");
        debuggerAttached = true;

        // 4. 动态批量执行
        return await executeDynamicApiBatch(tabId, apiConfig, taskData, token);
    } finally {
        if (debuggerAttached) {
            await chrome.debugger.detach({ tabId }).catch(() => {});
        }
        // 假设您有 releaseTab 方法
        releaseTab(platformCode, tabId);
    }
}

// 💥 CDP 网页沙箱批量执行引擎
async function executeDynamicApiBatch(tabId, apiConfig, taskData, token) {
    const expression = `(async () => {
        try {
            const currentToken = ${JSON.stringify(token)};
            const rawTaskData = ${JSON.stringify(taskData)};
            
            // 🚀 改进 1：如果 rawTaskData 为空，我们依然需要执行一次（为了处理只有 token 的情况）
            // 如果 rawTaskData 是 null/undefined/空数组，任务列表设为 [null]
            let tasks = Array.isArray(rawTaskData) ? rawTaskData : (rawTaskData ? [rawTaskData] : [null]);
            if (tasks.length === 0) tasks = [null]; 

            const buildBodyStr = ${JSON.stringify(apiConfig.buildBody || "")};
            let buildBodyFn = null;
            if (buildBodyStr) {
                const cleanStr = buildBodyStr.trim().replace(/(^"|"$)/g, '');
                buildBodyFn = eval("(" + cleanStr + ")"); 
            }

            const results = [];
            const apiUrl = "${apiConfig.apiUrl}";
            const method = "${apiConfig.apiMethod || 'POST'}";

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
                    fetchOptions.body = requestBody;
                }
                const res = await fetch(apiUrl, fetchOptions);
                if (!res.ok) throw new Error("HTTP 请求异常: " + res.status);
                return await ${apiConfig.responseType === 'json' ? 'res.json()' : 'res.text()'};
            }

            // 🚀 改进 2：统一循环，即使 param 为 null，也会进入 buildBodyFn 构造 Body
            for (const param of tasks) {
                let requestBody = null;
                if (buildBodyFn) {
                    // 💡 关键：确保这里的 key 名与前端配置函数中的变量名一致 (建议用 token)
                    requestBody = buildBodyFn({ param: param, token: currentToken });
                }
                
                const responseData = await funFetch(requestBody);
                results.push({ param: param, response: responseData });

                if (tasks.length > 1) {
                    await new Promise(r => setTimeout(r, 300)); 
                }
            }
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
    if (!result) throw new Error("网页沙箱执行失败 (可能是页面尚未加载完成)");
    if (!result.success) throw new Error("网页内执行报错: " + result.error);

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
                apiType: apiType,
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
                apiType: apiType,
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