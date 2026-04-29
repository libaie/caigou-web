/**
 * 修改说明：
 * 1. 将深色背景改为浅色背景，使用白色或浅色渐变
 * 2. 调整文字颜色，确保在浅色背景上清晰可读
 * 3. 特别修改铂金会员（type='2'）的色调，使用更明显的银色/灰色
 * 4. 修改边框颜色，使用更明显的边框
 * 5. 调整按钮样式，使其与浅色主题协调
 * 6. 修复权益描述文字颜色，确保清晰可读
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type SubscriptionPlanProps } from '../ts/types';
import { apiPreorder } from '../api';
import { useUser } from '../context/UserContext';
import { toast } from './Toast';

const SparkleIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-3 mt-1 flex-shrink-0">
    <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"/>
    <path d="M5 4L5.5 6L7.5 6.5L5.5 7L5 9L4.5 7L2.5 6.5L4.5 6L5 4Z" fill="currentColor" />
  </svg>
);

// 提取统一样式配置，键名直接对应 API 返回的 dictValue
const PLAN_STYLES: Record<string, { bg: string; border: string; title: string; price: string; btn: string; icon: string; glow: string; tagBg: string; text: string; featureText: string }> = {
  '1': { 
    bg: 'bg-gradient-to-br from-amber-50 to-orange-50', 
    border: 'border-amber-200 hover:border-amber-300', 
    title: 'text-amber-700', 
    price: 'text-amber-600',
    btn: 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm',
    icon: 'text-amber-500',
    glow: 'bg-amber-100',
    tagBg: 'bg-amber-500 text-white',
    text: 'text-amber-700',
    featureText: 'text-amber-800'
  },
  '2': { 
    bg: 'bg-gradient-to-br from-slate-50 to-gray-100', 
    border: 'border-slate-300 hover:border-slate-400', 
    title: 'text-slate-700', 
    price: 'text-slate-600',
    btn: 'bg-slate-500 hover:bg-slate-600 text-white shadow-sm',
    icon: 'text-slate-500',
    glow: 'bg-slate-100',
    tagBg: 'bg-slate-500 text-white',
    text: 'text-slate-700',
    featureText: 'text-slate-800'
  },
  '3': { 
    bg: 'bg-gradient-to-br from-cyan-50 to-blue-50', 
    border: 'border-cyan-200 hover:border-cyan-300', 
    title: 'text-cyan-700', 
    price: 'text-cyan-600',
    btn: 'bg-cyan-500 hover:bg-cyan-600 text-white shadow-sm',
    icon: 'text-cyan-500',
    glow: 'bg-cyan-100',
    tagBg: 'bg-cyan-500 text-white',
    text: 'text-cyan-700',
    featureText: 'text-cyan-800'
  },
  'default': { 
    bg: 'bg-gradient-to-br from-gray-50 to-gray-100', 
    border: 'border-gray-200 hover:border-gray-300', 
    title: 'text-gray-700', 
    price: 'text-gray-600',
    btn: 'bg-gray-500 hover:bg-gray-600 text-white shadow-sm',
    icon: 'text-gray-500',
    glow: 'bg-gray-100',
    tagBg: 'bg-gray-500 text-white',
    text: 'text-gray-700',
    featureText: 'text-gray-800'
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
    <div className={`rounded-2xl border ${styles.border} ${styles.bg} p-5 sm:p-6 relative flex flex-col h-full shadow-sm transition-all duration-300 hover:-translate-y-2 group overflow-hidden`}>
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-[50px] opacity-20 group-hover:opacity-40 transition-opacity ${styles.glow}`}></div>

      {tag && (
        <div className={`absolute top-0 right-0 text-white text-[10px] sm:text-xs font-bold px-3 sm:px-4 py-1 sm:py-1.5 rounded-bl-xl rounded-tr-2xl shadow-sm z-10 ${styles.tagBg}`}>
          {tag}
        </div>
      )}
      
      <div className="text-center mb-6 sm:mb-8 relative z-10">
        <h3 className={`text-lg sm:text-xl font-bold mb-3 sm:mb-4 tracking-wide ${styles.title}`}>{title}</h3>
        <div className="flex items-baseline justify-center gap-2">
          <span className={`text-3xl sm:text-4xl font-bold font-mono tracking-tighter ${styles.price}`}>¥{currentPrice}</span>
          <span className="text-gray-400 text-xs sm:text-sm line-through">¥{originalPrice}</span>
        </div>
        <div className={`text-xs sm:text-xs mt-2 sm:mt-3 inline-block px-3 py-1 rounded-full border ${styles.border} ${styles.text}`}>有效期: {validDays}</div>
      </div>
      
      <div className="flex-1 mt-1 sm:mt-2 relative z-10">
        <ul className="space-y-0">
          {features.map((feature, idx) => (
            <li key={idx} className={`flex items-start text-xs sm:text-sm border-b border-gray-100 py-3 sm:py-3.5 last:border-0 transition-colors ${styles.featureText}`}>
              <SparkleIcon />
              <span className="leading-relaxed font-medium">{feature}</span>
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