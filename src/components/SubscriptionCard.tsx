import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type SubscriptionPlanProps } from '../ts/types';
import { apiPreorder } from '../api';
import { useUser } from '../context/UserContext';
import { toast } from './Toast';

const SparkleIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-3 mt-1 flex-shrink-0 drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">
    <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"/>
    <path d="M5 4L5.5 6L7.5 6.5L5.5 7L5 9L4.5 7L2.5 6.5L4.5 6L5 4Z" fill="currentColor" />
  </svg>
);

// 提取统一样式配置，键名直接对应 API 返回的 dictValue
const PLAN_STYLES: Record<string, { bg: string; border: string; title: string; price: string; btn: string; icon: string; glow: string; tagBg: string }> = {
  '1': { 
    bg: 'bg-gradient-to-br from-amber-900/40 to-orange-900/10 backdrop-blur-xl', 
    border: 'border-amber-500/30 hover:border-amber-400', 
    title: 'text-amber-400', 
    price: 'text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-orange-400',
    btn: 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-900 shadow-[0_0_15px_rgba(245,158,11,0.3)] hover:shadow-[0_0_25px_rgba(245,158,11,0.6)]',
    icon: 'text-amber-400',
    glow: 'bg-amber-500',
    tagBg: 'bg-gradient-to-r from-amber-400 to-orange-500'
  },
  '2': { 
    bg: 'bg-gradient-to-br from-slate-700/40 to-slate-900/10 backdrop-blur-xl', 
    border: 'border-slate-400/30 hover:border-slate-300', 
    title: 'text-slate-300', 
    price: 'text-transparent bg-clip-text bg-gradient-to-r from-slate-200 to-slate-400',
    btn: 'bg-gradient-to-r from-slate-400 to-slate-500 text-slate-900 shadow-[0_0_15px_rgba(148,163,184,0.3)] hover:shadow-[0_0_25px_rgba(148,163,184,0.6)]',
    icon: 'text-slate-300',
    glow: 'bg-slate-400',
    tagBg: 'bg-gradient-to-r from-slate-300 to-slate-400'
  },
  '3': { 
    bg: 'bg-gradient-to-br from-cyan-900/40 to-blue-900/10 backdrop-blur-xl', 
    border: 'border-cyan-500/30 hover:border-cyan-400', 
    title: 'text-cyan-400', 
    price: 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-blue-400',
    btn: 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-900 shadow-[0_0_15px_rgba(0,240,255,0.3)] hover:shadow-[0_0_25px_rgba(0,240,255,0.6)]',
    icon: 'text-cyan-400',
    glow: 'bg-cyan-500',
    tagBg: 'bg-gradient-to-r from-cyan-400 to-blue-500'
  },
  'default': { 
    bg: 'bg-gradient-to-br from-gray-800/40 to-gray-900/10 backdrop-blur-xl', 
    border: 'border-gray-500/30 hover:border-gray-400', 
    title: 'text-gray-300', 
    price: 'text-transparent bg-clip-text bg-gradient-to-r from-gray-300 to-gray-400',
    btn: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white shadow-md',
    icon: 'text-gray-400',
    glow: 'bg-gray-500',
    tagBg: 'bg-gradient-to-r from-gray-500 to-gray-600'
  }
};

// 单张卡片组件
export const SubscriptionCard: React.FC<SubscriptionPlanProps> = ({ id, title, currentPrice, originalPrice, validDays, features, type, tag }) => {
  const [isLoading, setIsLoading] = useState(false);
  const styles = PLAN_STYLES[type] || PLAN_STYLES['default'];
  const { profile } = useUser();
  const navigate = useNavigate();

  const handlePreorderClick = async () => {
    if (!profile?.user?.userId) {
      toast.warning('请先登录');
      return;
    }

    const tierId = Number(id);
    if (!id || isNaN(tierId)) {
      console.error("无效的 tierId");
      return;
    }

    try {
      setIsLoading(true);

      const response = await apiPreorder({ tierId });

      if (response.code === 200 && response.data) {
        // 跳转到支付倒计时页面
        const params = new URLSearchParams({
          orderNo: response.data.orderNo,
          tierName: title,
          price: String(currentPrice),
          level: String(type),
        });
        navigate(`/order-pay?${params.toString()}`);
      } else {
        toast.error(response.msg || '预下单失败，请重试');
      }
    } catch (error) {
      console.error('订阅流程失败:', error);
      toast.error('预下单失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`rounded-2xl border ${styles.border} ${styles.bg} p-5 sm:p-6 relative flex flex-col h-full shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-2 group overflow-hidden`}>
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-[50px] opacity-20 group-hover:opacity-40 transition-opacity ${styles.glow}`}></div>

      {tag && (
        <div className={`absolute top-0 right-0 text-slate-900 text-[10px] sm:text-xs font-bold px-3 sm:px-4 py-1 sm:py-1.5 rounded-bl-xl rounded-tr-2xl shadow-sm z-10 ${styles.tagBg}`}>
          {tag}
        </div>
      )}
      
      <div className="text-center mb-6 sm:mb-8 relative z-10">
        <h3 className={`text-lg sm:text-xl font-bold mb-3 sm:mb-4 tracking-wide ${styles.title}`}>{title}</h3>
        <div className="flex items-baseline justify-center gap-2">
          <span className={`text-3xl sm:text-4xl font-bold font-mono tracking-tighter drop-shadow-md ${styles.price}`}>¥{currentPrice}</span>
          <span className="text-slate-500 text-xs sm:text-sm line-through">¥{originalPrice}</span>
        </div>
        <div className="text-slate-400 text-[10px] sm:text-xs mt-2 sm:mt-3 bg-white/5 inline-block px-3 py-1 rounded-full border border-white/10">有效期: {validDays}</div>
      </div>
      
      <div className="flex-1 mt-1 sm:mt-2 relative z-10">
        <ul className="space-y-0">
          {features.map((feature, idx) => (
            <li key={idx} className={`flex items-start text-xs sm:text-sm text-slate-300 border-b border-white/10 py-3 sm:py-3.5 last:border-0 group-hover:text-slate-200 transition-colors ${styles.icon}`}>
              <SparkleIcon />
              <span className="leading-relaxed font-light">{feature}</span>
            </li>
          ))}
        </ul>
      </div>
      
      <button 
        onClick={handlePreorderClick}
        disabled={isLoading}
        className={`w-full py-3 sm:py-3.5 rounded-xl text-sm sm:text-base font-bold transition-all mt-6 sm:mt-8 relative z-10 
          ${isLoading ? 'opacity-70 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-95'} 
          ${styles.btn}`}
      >
        {isLoading ? '处理中...' : '立即解锁权限'}
      </button>
    </div>
  );
};

// ==========================================
// 负责自适应排版的列表组件 (对外暴露这个组件)
// ==========================================
interface SubscriptionListProps {
  plans: SubscriptionPlanProps[];
}

export const SubscriptionList: React.FC<SubscriptionListProps> = ({ plans }) => {
  const count = plans.length;

  let gridClass = "grid gap-6 sm:gap-8 justify-center ";

  if (count === 1) {
    gridClass += "grid-cols-1 w-full max-w-sm mx-auto";
  } else if (count === 2) {
    gridClass += "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto";
  } else {
    gridClass += "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto";
  }

  return (
    <div className="w-full px-4 py-8">
      <div className={gridClass}>
        {plans.map((plan) => (
          <SubscriptionCard key={plan.id} {...plan} />
        ))}
      </div>
    </div>
  );
};