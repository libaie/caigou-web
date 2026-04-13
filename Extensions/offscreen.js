/*
 * 采购助手——隐身容器脚本
 *
 * 【作用】：通过 fetch + Token 执行平台 API 请求
 *
 * 【通信链路】
 *   background.js ←→ chrome.runtime.sendMessage ←→ offscreen.js（本文件）
 *
 * 【优势】
 *   - 完全不可见（不在任务栏 / Alt+Tab / 屏幕中出现）
 *   - 用户感知不到任何窗口
 *   - 支持并发多个平台的采集请求
 */

// ==========================================
// 监听 Background 的采集指令
// ==========================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action !== "SCRAPE_OFFSCREEN") return;

    const { platformId, apiUrl, apiMethod, buildBody, normalize, keyword } = message;
    console.log(`[Offscreen] 📡 [平台 ${platformId}] 收到采集请求: keyword="${keyword}"`);

    const handleSuccess = (data) => {
        console.log(`[Offscreen] ✅ [平台 ${platformId}] 采集成功，返回 ${Array.isArray(data) ? data.length : '未知'} 条数据`);
        sendResponse({ platformId, success: true, data });
    };

    const handleFail = (error) => {
        console.error(`[Offscreen] ❌ [平台 ${platformId}] 采集失败: ${error.message}`);
        sendResponse({ platformId, success: false, data: [], error: error.message });
    };

    if (!apiUrl) {
        handleFail(new Error("缺少请求配置(apiUrl)"));
        return true;
    }

    try {
        const method = apiMethod || "POST";
        let body;

        if (buildBody) {
            const buildBodyFn = new Function('kw', 'page', 'size', 'return ' + buildBody);
            body = buildBodyFn(keyword, 1, 20);
        }

        const headers = { "Content-Type": "application/json" };

        fetch(apiUrl, {
            method,
            headers,
            body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined
        })
        .then(res => {
            if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
            return res.json();
        })
        .then(rawData => {
            if (normalize) {
                try {
                    const normalizeFn = new Function('res', 'return ' + normalize);
                    const result = normalizeFn(rawData);
                    handleSuccess(result);
                } catch (err) {
                    handleFail(new Error(`数据标准化失败: ${err.message}`));
                }
            } else {
                handleSuccess(rawData);
            }
        })
        .catch(err => {
            handleFail(new Error(`请求失败: ${err.message}`));
        });

        return true; // 保持通道开放（异步响应）
    } catch (err) {
        handleFail(new Error(`请求构建失败: ${err.message}`));
        return true;
    }
});

console.log("[Offscreen] ✅ 采集引擎就绪，等待后台指令...");
