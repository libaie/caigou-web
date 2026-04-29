/**
 * 修改说明：
 * 1. 将深色玻璃面板改为浅色卡片样式 bg-white
 * 2. 调整图标颜色，使用更柔和的颜色
 * 3. 修改背景样式，使用浅色背景和边框
 * 4. 调整文字颜色为深色 text-slate-700
 * 5. 修改阴影效果，使用更柔和的阴影
 * 6. 保持原有的业务逻辑和状态管理不变
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiCheckCircle, FiXCircle, FiAlertCircle, FiInfo } from 'react-icons/fi';

// ==========================================
// Toast 类型与状态
// ==========================================
export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

let nextId = 0;

// 全局状态订阅者
type Listener = (toasts: ToastItem[]) => void;
const listeners = new Set<Listener>();
let globalToasts: ToastItem[] = [];

function notify() {
  listeners.forEach(l => l([...globalToasts]));
}

function addToast(type: ToastType, message: string, duration = 3000) {
  const id = nextId++;
  globalToasts = [...globalToasts, { id, type, message }];
  notify();
  setTimeout(() => {
    globalToasts = globalToasts.filter(t => t.id !== id);
    notify();
  }, duration);
}

function removeToast(id: number) {
  globalToasts = globalToasts.filter(t => t.id !== id);
  notify();
}

/** 命令式 API — 直接 import 调用 */
export const toast = {
  success: (msg: string, dur?: number) => addToast('success', msg, dur),
  error:   (msg: string, dur?: number) => addToast('error', msg, dur),
  warning: (msg: string, dur?: number) => addToast('warning', msg, dur),
  info:    (msg: string, dur?: number) => addToast('info', msg, dur),
};

// ==========================================
// 配置项
// ==========================================
const ICON_MAP = {
  success: <FiCheckCircle size={18} className="text-emerald-500" />,
  error:   <FiXCircle size={18} className="text-red-500" />,
  warning: <FiAlertCircle size={18} className="text-amber-500" />,
  info:    <FiInfo size={18} className="text-blue-500" />,
};

const BG_MAP = {
  success: 'border-emerald-200 bg-emerald-50 shadow-sm',
  error:   'border-red-200 bg-red-50 shadow-sm',
  warning: 'border-amber-200 bg-amber-50 shadow-sm',
  info:    'border-blue-200 bg-blue-50 shadow-sm',
};

// ==========================================
// Toast 容器组件 — 挂载在 App 根节点
// ==========================================
export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const ref = useRef(setToasts);

  useEffect(() => {
    const listener: Listener = (t) => ref.current(t);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);

  return (
    <div className="fixed inset-x-0 top-4 z-[9999] flex flex-col items-center pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className={`pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-xl border mb-3 min-w-[280px] max-w-[90vw] sm:max-w-md ${BG_MAP[t.type]}`}
            onClick={() => removeToast(t.id)}
          >
            {ICON_MAP[t.type]}
            <span className="text-sm text-slate-700 font-medium leading-relaxed">{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};