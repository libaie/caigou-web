import { useEffect, useCallback, useRef } from 'react';

/**
 * 封装向插件发送消息的 Hook
 */
export const useExtension = () => {
  // 使用 useCallback 保证函数引用稳定，避免子组件无意义的重渲染
  const sendToExtension = useCallback((action: string, payload: Record<string, any> = {}) => {
    window.postMessage({
      source: "WEB_DASHBOARD",
      action,
      ...payload
    }, "*");
  }, []);

  return { sendToExtension };
};

/**
 * 封装监听插件消息的 Hook (自带防内存泄漏装甲)
 * * @param targetAction 要监听的具体动作，例如 "PLATFORM_RESULT"
 * @param callback 收到消息后的处理函数
 */
export const useExtensionListener = (targetAction: string, callback: (data: any) => void) => {
  // 使用 useRef 保存最新的 callback，防止闭包陷阱
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const { data } = event;
      
      // 1. 必须是来自插件 Background 的消息
      if (!data || data.source !== "EXTENSION_BACKGROUND") return;

      // 2. 匹配我们想监听的 Action
      if (data.action === targetAction) {
        callbackRef.current(data); // 触发回调
      }
    };

    // 挂载监听器
    window.addEventListener("message", handleMessage);

    // 🛡️ 组件卸载时自动清理监听器，绝对不会内存泄漏！
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [targetAction]); // 只有 targetAction 改变时才重新绑定
};