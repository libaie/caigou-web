/**
 * 统一认证状态管理
 * 替代散落各处的 localStorage.getItem('token') 调用
 *
 * 核心机制：全局 token 变更订阅器
 * - setToken / clearToken 写入 localStorage 后通知所有 useAuth 实例
 * - 任意组件登录后，Header/App/Context 的 isAuthenticated 同步更新
 */
import { useState, useEffect, useCallback } from 'react';

const TOKEN_KEY = 'token';

// -------- 全局订阅器 --------
type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach(fn => fn());
}

// -------- hook --------
export function useAuth() {
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));

  useEffect(() => {
    const fn = () => setTokenState(localStorage.getItem(TOKEN_KEY));
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }, []);

  const isAuthenticated = !!token;

  const setToken = useCallback((t: string) => {
    localStorage.setItem(TOKEN_KEY, t);
    notify();
  }, []);

  const clearToken = useCallback(() => {
    clearTokenSync();
  }, []);

  return { token, isAuthenticated, setToken, clearToken };
}

// -------- 非组件场景 API（request.ts 等）--------

/** 读取当前 token */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/** 清除 token + 通知所有 useAuth 实例 */
export function clearTokenSync(): void {
  localStorage.removeItem(TOKEN_KEY);
  notify();
}
