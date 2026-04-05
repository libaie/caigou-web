import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiX } from 'react-icons/fi';

// ==========================================
// 确认弹窗组件（简化版）- 跟随按钮位置
// ==========================================
interface SimpleConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'warning' | 'primary';
  buttonRect?: DOMRect | null; // 触发按钮的位置信息
}

const SimpleConfirmModal: React.FC<SimpleConfirmModalProps> = ({
  open,
  title,
  message,
  confirmText = '确认',
  cancelText = '取消',
  onConfirm,
  onCancel,
  variant = 'danger',
  buttonRect
}) => {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  // 计算弹窗位置（水平额外左移 400px 测试）
  const updatePosition = useCallback(() => {
    if (!buttonRect || !modalRef.current) return;
    
    const modalWidth = modalRef.current.offsetWidth;
    console.log('计算位置 - 按钮位置:', buttonRect, '弹窗宽度:', modalRef);
    // const top = buttonRect.top/2 + buttonRect.height + 8; // 按钮下方 8px
    const top = modalRef.current.getBoundingClientRect().top + window.scrollY - 90; // 固定在当前视口位置
    const left = buttonRect.left + buttonRect.width / 2 - modalWidth / 2 - 300; // 额外左移 400px
    setPosition({ top , left });
  }, [buttonRect]);

  // buttonRect 变化或弹窗渲染后计算位置
  useEffect(() => {
    if (!buttonRect) {
      setPosition(null);
      return;
    }
    
    // 立即尝试
    updatePosition();
    
    // 延迟再试一次，确保拿到正确的 offsetWidth
    const timer = setTimeout(updatePosition, 50);
    return () => clearTimeout(timer);
  }, [buttonRect, updatePosition]);

  // 监听窗口滚动/缩放，跟随按钮位置
  useEffect(() => {
    if (!open || !buttonRect) return;
    
    const handleUpdate = () => {
      updatePosition();
    };
    
    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('resize', handleUpdate);
    return () => {
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('resize', handleUpdate);
    };
  }, [open, buttonRect, updatePosition]);

  const variantStyles = {
    danger: 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 shadow-[0_0_10px_rgba(239,68,68,0.3)]',
    warning: 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]',
    primary: 'bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-500 shadow-[0_0_10px_rgba(52,211,153,0.3)]'
  };

  if (!open) return null;

  // 如果还没计算好位置，使用默认位置（屏幕中央）
  const top = position?.top ?? (window.innerHeight / 2 - 150);
  const left = position?.left ?? (window.innerWidth / 2 - 200);

  return (
    <AnimatePresence>
      {/* 遮罩 */}
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200]"
        onClick={onCancel}
      />
      {/* 弹窗 - 固定定位 */}
      <div
        key="modal"
        ref={modalRef}
        className="fixed z-[201]"
        style={{
          top,
          left,
          width: '400px',
          maxWidth: 'calc(100vw - 32px)',
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ type: 'spring', damping: 25, stiffness: 400 }}
          className="glass-panel border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
          onClick={e => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-white/10 flex justify-between items-center bg-slate-900/50">
            <h3 className="text-base font-bold text-slate-100 flex items-center">
              {variant === 'danger' && <div className="w-1.5 h-4 bg-red-500 rounded-full mr-2 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>}
              {variant === 'warning' && <div className="w-1.5 h-4 bg-amber-500 rounded-full mr-2 shadow-[0_0_8px_rgba(245,158,11,0.8)]"></div>}
              {variant === 'primary' && <div className="w-1.5 h-4 bg-cyan-500 rounded-full mr-2 shadow-[0_0_8px_rgba(0,240,255,0.8)]"></div>}
              {title}
            </h3>
            <button onClick={onCancel} className="text-slate-400 hover:text-slate-200 transition-colors">
              <FiX size={18} />
            </button>
          </div>
          
          <div className="p-5">
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{message}</p>
          </div>
          
          <div className="px-5 py-3 border-t border-white/10 flex justify-end gap-3 bg-slate-900/50">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm text-slate-400 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-slate-200 transition-all"
            >
              {cancelText}
            </button>
            <button
              onClick={() => { onConfirm(); onCancel(); }}
              className={`px-5 py-2 rounded-lg text-sm font-bold text-white transition-all ${variantStyles[variant]}`}
            >
              {confirmText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default SimpleConfirmModal;
