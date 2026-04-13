/*
 * 全能盯梢者（Token Monitor）
 *
 * 【作用】：注入到各平台网站页面（如 dian2.ysbang.cn、mall.yaoex.com 等），
 *           自动检测用户登录后的 Token，并上报给 Background。
 *
 * 【注入时机】：通过 manifest.json 的 content_scripts 配置，
 *              当用户访问配置的平台域名时，在页面加载完成后自动注入。
 *
 * 【工作流程】
 *   1. 页面加载 → 向 Background 查询当前域名对应的平台配置
 *   2. 收到配置（platformId + tokenKey + tokenStorageType）
 *   3. 每 1.5 秒扫描一次浏览器的存储（cookie / localStorage / sessionStorage）
 *   4. 检测到 Token → 发送 TOKEN_OBTAINED 给 Background
 *   5. 停止扫描（Token 已捕获，不需要继续轮询）
 *
 * 【Token 存储类型适配】
 *   - cookie：从 document.cookie 中查找
 *   - localStorage：从 window.localStorage 中查找
 *   - sessionStorage：从 window.sessionStorage 中查找
 *   - 自动检测：如果数据库未配置 tokenKey，自动扫描常见 Token 字段
 *
 * 【采集功能】（SCRAPE_IN_TAB）
 *   除了检测 Token，还响应 Background 发来的采集指令，
 *   在已登录的页面环境中发起 API 请求（绕过跨域 CORS 限制）。
 */

// ==========================================
// 日志头标记
// ==========================================
console.log("🕵️ [全能盯梢者] 已潜伏，正在扫描环境...");

// ==========================================
// Token 扫描逻辑
// ==========================================

/**
 * 从 Cookie 中获取指定名称的值
 *
 * @param {string} name - Cookie 名称
 * @returns {string|null} - Cookie 值，未找到返回 null
 */
function getClientCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    if (match) return decodeURIComponent(match[2]);
    return null;
}

/**
 * 通用 Token 获取函数 — 适配所有存储类型
 *
 * 支持三种浏览器存储：
 *   - cookie：通过 document.cookie 获取
 *   - localStorage：通过 window.localStorage 获取
 *   - sessionStorage：通过 window.sessionStorage 获取
 *   - 默认/自动：遍历三种存储尝试获取
 *
 * @param {string} storageType - 存储类型（cookie / localStorage / sessionStorage）
 * @param {string} key - Token 的 key 名称（如 "Token"、"HT_CACHE_TOKEN"）
 * @returns {string|null} - Token 值，未找到返回 null
 */
function getTokenFromStorage(storageType, key) {
    switch (storageType) {
        case 'localStorage':
            return window.localStorage.getItem(key);
        case 'sessionStorage':
            return window.sessionStorage.getItem(key);
        case 'cookie':
            return getClientCookie(key);
        default:
            // 自动模式：依次尝试所有存储方式
            return window.localStorage.getItem(key)
                || window.sessionStorage.getItem(key)
                || getClientCookie(key);
    }
}

// 扫描定时器引用（用于清理）
let scanTimer = null;

/**
 * 开始 Token 扫描
 *
 * 核心逻辑：
 *   1. 如果数据库配置了 tokenKey → 精确扫描
 *   2. 如果没配置 tokenKey → 自动扫描常见 Token 字段
 *   3. 检测到 Token 后 → 上报给 Background → 停止扫描
 *
 * @param {Object} config - 平台配置
 * @param {string} config.platformId - 平台 ID
 * @param {string} config.tokenKey - Token key 名称（可选）
 * @param {string} config.tokenStorageType - 存储类型（可选）
 */
function startTokenScan(config) {
    console.log("🎯 [盯梢者] 收到扫描配置:", config);

    // 清除之前的扫描（防止重复启动）
    if (scanTimer) {
        clearInterval(scanTimer);
    }

    const { platformId, tokenKey, tokenStorageType } = config;

    if (!platformId) {
        console.error("❌ [盯梢者] 缺少 platformId！", config);
        return;
    }

    console.log(`🎯 [盯梢者] 开始扫描平台 ${platformId}，Token key: ${tokenKey || '(自动检测)'}, 存储类型: ${tokenStorageType || '(自动)'}`);

    // 每 1.5 秒扫描一次
    scanTimer = setInterval(() => {
        let foundToken = null;

        if (tokenKey) {
            // 精确匹配：直接使用平台配置的 tokenKey
            foundToken = getTokenFromStorage(tokenStorageType, tokenKey);
        } else {
            // 自动检测：扫描常见 Token 字段
            const commonKeys = [
                'Token', 'token',
                'HT_CACHE_TOKEN', 'XMYC_TOKEN', 'YBM_TOKEN',
                'Authorization', 'access_token', 'jwt', 'sessionId'
            ];
            for (const key of commonKeys) {
                foundToken = getTokenFromStorage(tokenStorageType, key);
                if (foundToken) {
                    console.log(`🔍 [盯梢者] 自动匹配到 Token key: ${key}`);
                    break;
                }
            }
            // 还没找到 → 尝试 cookie 中的所有字段
            if (!foundToken) {
                const cookies = document.cookie.split(';');
                for (const cookie of cookies) {
                    const [k, v] = cookie.trim().split('=');
                    if (v && v.length > 10) { // 简单判断：值长度 > 10 可能是 Token
                        foundToken = decodeURIComponent(v);
                        console.log(`🔍 [盯梢者] 在 cookie 中发现疑似 Token: ${k}`);
                        break;
                    }
                }
            }
        }

        // 捕获到 Token → 上报给 Background → 停止扫描
        if (foundToken) {
            console.log(`🎉 [盯梢者] 捕获成功！平台 ${platformId} Token: ${foundToken.substring(0, 20)}...`);
            chrome.runtime.sendMessage({
                action: "TOKEN_OBTAINED",
                platform: platformId,
                token: foundToken
            });
            clearInterval(scanTimer);
            scanTimer = null;
        }
    }, 1500);
}

// ==========================================
// 消息监听（来自 Background 的指令）
// ==========================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

    /**
     * SCRAPE_IN_TAB — 采集指令
     *
     * 当 Background 调用 scrapeViaTab() 时，
     * 向当前 Tab（已登录的平台页面）发送此消息，
     * token-monitor 负责发起 API 请求并返回数据。
     *
     * 为什么需要通过 Content Script 发请求？
     *   - 平台 API 可能有 CORS 限制，Background 的 fetch 会被拦截
     *   - Content Script 在平台页面内运行，自带登录态 Cookie，不受 CORS 限制
     */
    if (message.action === "SCRAPE_IN_TAB") {
        console.log("📡 [盯梢者] 收到采集请求:", message);

        const { apiUrl, buildBody, keyword } = message;

        try {
            // 解析 buildBody 函数字符串 → 构建请求体
            const buildBodyFn = new Function('kw', 'page', 'size', 'return ' + buildBody);
            const requestBody = buildBodyFn(keyword, 1, 20);

            // 发起平台 API 请求
            fetch(apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: typeof requestBody === 'string' ? requestBody : JSON.stringify(requestBody)
            })
            .then(res => res.json())
            .then(data => {
                console.log("✅ [盯梢者] 采集成功，返回", Array.isArray(data) ? data.length : '未知', "条数据");
                sendResponse({ success: true, data });
            })
            .catch(err => {
                console.error("❌ [盯梢者] 请求失败:", err);
                sendResponse({ success: false, error: err.message });
            });

            return true; // 保持消息通道开放（异步响应）
        } catch (err) {
            console.error("❌ [盯梢者] 构建请求失败:", err);
            sendResponse({ success: false, error: err.message });
        }
    }

    /**
     * START_TOKEN_SCAN — 启动扫描指令（保留兼容，当前使用自动查询方式）
     *
     * 旧版方案：Background 主动发送扫描配置
     * 新版方案：token-monitor 页面加载时主动查询 Background
     */
    if (message.action === "START_TOKEN_SCAN") {
        console.log("🎯 [盯哨者] 收到扫描配置:", message.config);
        startTokenScan(message.config);
        sendResponse({ success: true });
    }
});

// ==========================================
// 页面加载时自动查询平台配置并启动扫描
// ==========================================
(async function initTokenScan() {
    const hostname = window.location.hostname;
    console.log(`🕵️ [盯梢者] 当前域名: ${hostname}`);

    // 向 Background 查询当前域名对应的平台配置
    try {
        const response = await new Promise((resolve) => {
            chrome.runtime.sendMessage(
                { action: "GET_PLATFORM_CONFIG_BY_DOMAIN", domain: hostname },
                (res) => resolve(res)
            );
        });

        if (response && response.config) {
            console.log("🎯 [盯梢者] 获取到平台配置:", response.config);
            startTokenScan(response.config);
        } else {
            console.log("🕵️ [盯梢者] 当前域名未配置平台，跳过扫描");
        }
    } catch (err) {
        console.error("❌ [盯梢者] 查询配置失败:", err);
    }
})();
