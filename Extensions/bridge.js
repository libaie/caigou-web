/*
 * 桥接器（Bridge.js）—— CloneUI 前端 ↔ Extension Background 的通信桥梁
 *
 * 【注入时机】：Content Script，注入到 CloneUI 页面（localhost / 生产域名）
 *
 * 【通信方向】
 *   ← 前端 → 后台：window.postMessage → chrome.runtime.sendMessage
 *   → 后台 → 前端：chrome.tabs.sendMessage → window.postMessage
 *
 * 【为什么需要 Bridge？】
 *   - 前端 React 运行在普通 Web 环境，无法直接调用 chrome.* API
 *   - Content Script 是唯一同时能接触 window.postMessage 和 chrome.runtime API 的地方
 *
 * 【去重机制】
 *   - 同一个扩展推送消息，只转发给前端一次
 *   - 通过 messageFingerprint（action + 关键字段）去重
 *   - 5秒内重复的同一消息会被丢弃
 *
 * 【防止重复调用】
 *   - syncToken 由前端 React 层控制（useEffect），不是 bridge 的问题
 *   - 但如果 bridge 重复触发 PLATFORM_READY，会导致多次调用
 *   - 此处加全局去重：同一 PLATFORM_READY 消息只转发一次
 */

console.log("🔗 [桥接器] Content Script 已注入，当前 URL:", window.location.href);

// 去重：后台推送消息的指纹集合
const SEEN_PUSH = new Set();

function fingerprint(msg) {
    return `${msg.action}-${msg.platform || msg.platformCode || ''}-${msg.taskId || ''}-${msg.token || ''}`;
}

// ==========================================
// 前端 → 后台：转发用户操作指令
// ==========================================
window.addEventListener("message", (event) => {
    if (event.data && event.data.source === "WEB_DASHBOARD") {
        const msg = event.data;
        console.log(`🔗 [桥接器] 前端 → 后台: ${msg.action}`, msg);

        try {
            // 尝试调用 API
            chrome.runtime.sendMessage(msg, (response) => {
                if (chrome.runtime.lastError) {
                    console.error(`❌ [桥接器] 转发 ${msg.action} 失败:`, chrome.runtime.lastError.message);
                    return;
                }

                if (response !== undefined) {
                    window.postMessage({
                        source: "EXTENSION_BACKGROUND",
                        action: "SYNC_RESPONSE",
                        originalAction: msg.action,
                        data: response
                    }, "*");
                }
            });
        } catch (error) {
            // 拦截上下文失效的错误
            if (error.message.includes("Extension context invalidated")) {
                console.warn("⚠️ 插件已更新或重启，当前页面的连接已断开，请刷新网页重试！");
                
                // 你也可以在这里向前端反向 push 一条消息，让 React 弹个 Toast 提示用户刷新页面
                window.postMessage({
                    source: "EXTENSION_BACKGROUND",
                    action: "EXTENSION_INVALIDATED"
                }, "*");
                
            } else {
                console.error("❌ 未知扩展错误:", error);
            }
        }
    }
});


// ==========================================
// 后台 → 前端：接收扩展推送的消息（带去重）
// ==========================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // 去重：同一推送消息只转发一次
    const fp = fingerprint(message);
    if (SEEN_PUSH.has(fp)) {
        console.log(`🔗 [桥接器] ⏭️ 跳过重复推送: ${message.action}`);
        sendResponse({ status: "bridge_dedup" });
        return;
    }
    SEEN_PUSH.add(fp);
    
    // 5 秒后清理（防止内存泄漏）
    setTimeout(() => SEEN_PUSH.delete(fp), 5000);

    console.log(`🔗 [桥接器] ← 后台推送: ${message.action}`, message);

    // 转发给前端 React 应用（加异常保护，防止页面已卸载）
    try {
        window.postMessage({
            source: "EXTENSION_BACKGROUND",
            ...message
        }, "*");
    } catch (e) {
        console.warn('[桥接器] window.postMessage 失败 (上下文可能已失效):', e.message);
    }

    sendResponse({ status: "bridge_received" });
});

console.log("✅ [桥接器] 监听器已全部注册，等待消息...");
