import React from 'react';
import { motion } from 'motion/react';
import { FiX, FiInfo } from 'react-icons/fi';
import { type ModalState } from '../ts/types';

interface VerifyModalProps {
  state: ModalState;
  onClose: () => void;
  onVerify: () => void;
  onConfirm: () => void;
}

export const VerifyModal: React.FC<VerifyModalProps> = ({ state, onClose, onVerify, onConfirm }) => {
  if (!state.visible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-md transition-opacity duration-300">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="glass-panel w-[420px] overflow-hidden relative border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] mx-4"
      >
        {/* 氛围光晕 */}
        <div className="absolute top-[-50px] right-[-50px] w-[150px] h-[150px] bg-cyan-500/20 rounded-full blur-[40px] pointer-events-none" />
        <div className="absolute bottom-[-50px] left-[-50px] w-[150px] h-[150px] bg-blue-500/20 rounded-full blur-[40px] pointer-events-none" />

        <div className="px-6 py-5 border-b border-white/10 flex justify-between items-center relative z-10 bg-slate-900/50">
          <h3 className="text-lg font-bold text-slate-100 flex items-center">
            <div className="w-1.5 h-4 bg-cyan-400 rounded-full mr-2 shadow-[0_0_8px_rgba(0,240,255,0.8)]"></div>
            授权链路验证
          </h3>
          <button onClick={onClose} disabled={state.isVerifying} className="text-slate-400 hover:text-cyan-400 transition-colors disabled:opacity-50 hover:rotate-90 transform duration-300">
            <FiX size={20} />
          </button>
        </div>
        
        <div className="p-6 relative z-10">
          <div className="flex items-start text-slate-300 text-sm leading-relaxed bg-white/5 p-4 rounded-xl border border-white/5 shadow-inner">
            <div className="mt-0.5 text-cyan-400 mr-3 drop-shadow-[0_0_5px_rgba(0,240,255,0.5)]"><FiInfo size={20} /></div>
            <p>
              前往验证跨域授权。如果确定【<span className="font-bold text-cyan-300 drop-shadow-md">{state.platformName}</span>】已在当前环境登录，请点击右下角的<strong className="text-cyan-400 mx-1">校验状态</strong>；否则请点击<strong className="text-emerald-400 mx-1">前往授权</strong>打开平台网页。
            </p>
          </div>
        </div>
        
        <div className="px-6 py-4 border-t border-white/10 flex justify-end items-center gap-3 relative z-10 bg-slate-900/50">
          <button onClick={onClose} disabled={state.isVerifying} className="px-4 py-2.5 text-sm font-medium text-slate-400 hover:text-slate-200 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50">
            关闭
          </button>
          
          <button onClick={onVerify} disabled={state.isVerifying} className="px-4 py-2.5 text-sm font-medium glass-button text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10 flex items-center disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_10px_rgba(0,240,255,0.1)]">
            {state.isVerifying ? (
              <><span className="animate-spin inline-block w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full mr-2"></span> 链路校验中...</>
            ) : '校验状态'}
          </button>
          
          <button onClick={onConfirm} disabled={state.isVerifying} className="px-5 py-2.5 text-sm font-bold text-slate-900 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)] hover:shadow-[0_0_20px_rgba(52,211,153,0.5)] rounded-lg transition-all disabled:opacity-50 hover:-translate-y-0.5">
            前往授权
          </button>
        </div>
      </motion.div>
    </div>
  );
};