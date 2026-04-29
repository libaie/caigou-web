/**
 * 修改说明：
 * 1. 将深色主题改为浅色主题
 * 2. 优化字体颜色，确保清晰可读
 * 3. 调整卡片样式，使用白色背景
 * 4. 修改按钮样式，使用蓝色主色调
 * 5. 保持原有的业务逻辑不变
 */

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

  // 计算弹窗位置
  const updatePosition = useCallback(() => {
    if (!buttonRect || !modalRef.current) return;
    
    const modalWidth = modalRef.current.offsetWidth;
    const top = modalRef.current.getBoundingClientRect().top + window.scrollY - 90;
    const left = buttonRect.left + buttonRect.width / 2 - modalWidth / 2 - 300;
    setPosition({ top , left });
  }, [buttonRect]);

  // buttonRect 变化或弹窗渲染后计算位置
  useEffect(() => {
    if (!buttonRect) {
      setPosition(null);
      return;
    }
    
    updatePosition();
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
    danger: 'bg-red-500 hover:bg-red-600 text-white',
    warning: 'bg-amber-500 hover:bg-amber-600 text-white',
    primary: 'bg-blue-600 hover:bg-blue-700 text-white'
  };

  const variantColors = {
    danger: 'bg-red-500',
    warning: 'bg-amber-500',
    primary: 'bg-blue-500'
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
        className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[200]"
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
          className="bg-white rounded-xl border border-slate-200 shadow-xl"
          onClick={e => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-xl">
            <h3 className="text-base font-bold text-slate-800 flex items-center">
              <div className={`w-1.5 h-4 ${variantColors[variant]} rounded-full mr-2`}></div>
              {title}
            </h3>
            <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded hover:bg-slate-100">
              <FiX size={18} />
            </button>
          </div>
          
          <div className="p-5">
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{message}</p>
          </div>
          
          <div className="px-5 py-3 border-t border-slate-200 flex justify-end gap-3 bg-slate-50 rounded-b-xl">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all"
            >
              {cancelText}
            </button>
            <button
              onClick={() => { onConfirm(); onCancel(); }}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${variantStyles[variant]}`}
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