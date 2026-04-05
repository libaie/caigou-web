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
  success: <FiCheckCircle size={18} className="text-emerald-400" />,
  error:   <FiXCircle size={18} className="text-red-400" />,
  warning: <FiAlertCircle size={18} className="text-amber-400" />,
  info:    <FiInfo size={18} className="text-cyan-400" />,
};

const BG_MAP = {
  success: 'border-emerald-500/30 bg-emerald-500/10 backdrop-blur-xl shadow-[0_0_20px_rgba(16,185,129,0.15)]',
  error:   'border-red-500/30 bg-red-500/10 backdrop-blur-xl shadow-[0_0_20px_rgba(239,68,68,0.15)]',
  warning: 'border-amber-500/30 bg-amber-500/10 backdrop-blur-xl shadow-[0_0_20px_rgba(245,158,11,0.15)]',
  info:    'border-cyan-500/30 bg-cyan-500/10 backdrop-blur-xl shadow-[0_0_20px_rgba(6,182,212,0.15)]',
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
            <span className="text-sm text-slate-200 font-medium leading-relaxed">{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
