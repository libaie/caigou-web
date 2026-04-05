import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
// 引入刚刚优化后的 SubscriptionList
import { SubscriptionList } from './SubscriptionCard'; 
import { FiRefreshCw } from 'react-icons/fi';
import { apiGetSubscriptionPlans } from '../api';

interface PlanItem {
  tierId: number;
  tierName: string; 
  memberLevel: number; 
  cardTitle: string;
  price: number;
  durationDays: number;
  cardTag: string | null;
  privileges: string;
}

interface TierDictItem {
  dictLabel: string;
  dictValue: string;
}

export const SubscriptionManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('1'); 
  const [plans, setPlans] = useState<Record<string, any[]>>({});
  const [tabs, setTabs] = useState<TierDictItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGetSubscriptionPlans().then((res: any) => {
      if (res.code === 200) {
        const rawPlans: PlanItem[] = Array.isArray(res.data) ? res.data : [];
        const tierDicts: TierDictItem[] = Array.isArray(res.tierDict) ? res.tierDict : [];

        const availableTabs = tierDicts.filter(t => t.dictValue !== '0');
        setTabs(availableTabs);

        if (availableTabs.length > 0 && !availableTabs.find(t => t.dictValue === activeTab)) {
          setActiveTab(availableTabs[0].dictValue);
        }

        const groupedPlans: Record<string, any[]> = {};
        
        rawPlans.forEach(p => {
          const tierKey = p.memberLevel ? p.memberLevel.toString() : 'unknown';
          
          const formatted = {
            id: p.tierId.toString(),
            type: tierKey, // 传入 type，用于匹配颜色样式
            title: p.cardTitle || '未知套餐',
            currentPrice: p.price || 0,
            originalPrice: (p.price * 1.5).toFixed(0), 
            validDays: `${p.durationDays || 0} 天`,
            memberLevel: p.memberLevel,
            tag: p.cardTag || '',
            features: p.privileges ? p.privileges.split(',') : []
          };

          if (!groupedPlans[tierKey]) {
            groupedPlans[tierKey] = [];
          }
          groupedPlans[tierKey].push(formatted);
        });

        setPlans(groupedPlans);
      } else {
        console.error('Subscription API Error:', res.msg);
      }
    }).catch(err => {
      console.error('Subscription API Exception:', err);
    }).finally(() => {
      setLoading(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getTabStyle = (dictValue: string) => {
    switch (dictValue) {
      case '1': return 'from-amber-400 to-orange-500 shadow-[0_0_15px_rgba(245,158,11,0.4)]'; 
      case '2': return 'from-slate-300 to-slate-500 shadow-[0_0_15px_rgba(148,163,184,0.4)]'; 
      case '3': return 'from-cyan-400 to-blue-500 shadow-[0_0_15px_rgba(0,240,255,0.4)]';  
      default: return 'from-gray-400 to-gray-600 shadow-md';
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full min-h-[400px] sm:min-h-[600px]">
      
      {/* 动态渲染 Tabs */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:space-x-4 mb-6 sm:mb-10 sm:justify-center -mx-4 px-4 sm:mx-0 sm:px-0">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.dictValue;
          const themeStyle = getTabStyle(tab.dictValue);
          
          return (
            <button 
              key={tab.dictValue}
              onClick={() => setActiveTab(tab.dictValue)} 
              className={`flex-shrink-0 px-6 sm:px-8 py-2 sm:py-2.5 rounded-full text-xs sm:text-base font-bold transition-all duration-300 relative overflow-hidden mr-3 sm:mr-0 ${
                isActive 
                  ? `bg-gradient-to-r ${themeStyle} text-slate-900` 
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-white/10 hover:bg-slate-700'
              }`}
            >
              <span className="relative z-10">{tab.dictLabel}</span>
              {isActive && <div className="absolute inset-0 bg-white/20 z-0 mix-blend-overlay"></div>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <FiRefreshCw className="animate-spin text-cyan-400 mr-3" size={24} />
          <span className="text-slate-400">正在获取最新订阅方案...</span>
        </div>
      ) : (
        <motion.div 
          key={activeTab}
          initial={{ opacity: 0, x: 20 }} 
          animate={{ opacity: 1, x: 0 }} 
          // 移除了手写的网格 class，完全交由 SubscriptionList 处理
        >
          {/* 直接传入当前选中 Tab 下对应的数据数组 */}
          <SubscriptionList plans={plans[activeTab] || []} />
        </motion.div>
      )}
    </motion.div>
  );
};