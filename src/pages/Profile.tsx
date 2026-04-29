/**
 * 修改说明：
 * 1. 将深色玻璃面板改为浅色卡片样式 bg-white
 * 2. 调整用户信息区块样式，使用浅色背景
 * 3. 修改导航菜单样式，使用柔和的蓝色作为主色调
 * 4. 调整主内容区样式，使用白色背景和浅色边框
 * 5. 修改文字颜色为深色 text-slate-700
 * 6. 调整登录提醒弹窗样式，使用浅色背景
 * 7. 移除动态光效，改为简洁的设计
 * 8. 增加适当的留白和间距
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MENU_ITEMS } from '../ts/constants';
import { AccountManager } from '../components/AccountManager';
import { SubscriptionManager } from '../components/SubscriptionManager';
import { ReferralManager } from '../components/ReferralManager';
import { OrdersPanel } from './Orders';
import { FiHexagon, FiClock, FiAlertCircle, FiAlertTriangle, FiX } from 'react-icons/fi';
import { useUser } from '../context/UserContext';
import { usePlatform } from '../context/PlatformContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getLevelColor } from '../utils/levelColors';
import { maskPhone } from '../utils/maskPhone';
import { usePendingOrders } from '../hooks/usePendingOrders';

/** 格式化倒计时 → m:ss */
const fmtCountdown = (s: number) => {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
};

const Profile: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [activeMenu, setActiveMenu] = useState<string>(searchParams.get('tab') || 'account');
  const { profile } = useUser();
  const { platforms, loading: platformLoading, refreshPlatforms } = usePlatform();
  const navigate = useNavigate();
  const { orders: pendingOrders } = usePendingOrders();

  // 全局登录提醒状态
  const [showReminder, setShowReminder] = useState(false);
  const [reminderList, setReminderList] = useState<string[]>([]);

  // 检测需要登录的平台
  useEffect(() => {
    if (platformLoading) return;
    const needLogin = platforms.filter(p => p.bindStatus === 1 && p.loginStatus === 0);
    if (needLogin.length > 0) {
      setReminderList(needLogin.map(p => p.platformName));
      setShowReminder(true);
    } else {
      setShowReminder(false);
      setReminderList([]);
    }
  }, [platforms, platformLoading]);

  useEffect(() => {
    if (activeMenu === 'account') {
      refreshPlatforms();
    }
  }, [activeMenu, refreshPlatforms]);

  const userProfile = profile?.user ? {
    ...profile.user,
    nickname: profile.user.nickName || maskPhone(profile.user.phone),
    memberLevel: profile.user.memberLevel,
    memberLevelName: profile.memberLevelName
  } : null;

  const levelColor = getLevelColor(userProfile?.memberLevel);

  const handleMenuClick = (id: string) => {
    if (id === 'agreement') {
      navigate('/terms');
    } else if (id === 'privacy') {
      navigate('/privacy');
    } else if (id === 'orders') {
      setActiveMenu('orders');
    } else {
      setActiveMenu(id);
    }
  };

  return (
    <div className="w-full relative z-10 pb-20 flex flex-col md:flex-row gap-6">
      
      {/* 侧边导航栏 / 移动端顶部导航 */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="w-full md:w-64 flex-shrink-0"
      >
        <div className="bg-white overflow-hidden border border-slate-200/80 shadow-sm rounded-xl relative">
          {/* 用户基础信息区块 */}
          <div className="p-4 sm:p-6 border-b border-slate-200/80 bg-slate-50 flex md:flex-col items-center relative overflow-hidden">
            <div className="relative mb-0 md:mb-3 mr-4 md:mr-0">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center border border-slate-200 shadow-sm overflow-hidden">
                {userProfile?.avatar ? (
                  <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <FiHexagon className="text-blue-500" size={24} />
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-sm"></div>
            </div>
            <div className="flex flex-col md:items-center">
              <h3 className="text-slate-700 font-bold tracking-wide text-sm sm:text-base">{userProfile?.nickname || '加载中...'}</h3>
              <span className={`text-[12px] mt-1 px-2.5 py-0.5 rounded border font-medium ${levelColor.text} ${levelColor.bg} ${levelColor.border}`}>
                {userProfile?.memberLevelName || '普通会员'}
              </span>
              <div className="text-[11px] text-slate-500 mt-2">余额: ¥{userProfile?.balance?.toFixed(2) ?? '0.00'}</div>
              <div className="text-[11px] text-slate-500">有效期至: {userProfile?.memberExpireTime || '未知'}</div>
              {userProfile?.referrerCode && (
                <div className="text-[10px] text-blue-600 mt-1">推荐人码: {userProfile.referrerCode}</div>
              )}
            </div>
          </div>

          {/* 待支付订单提示 (B) */}
          {pendingOrders.length > 0 && (
            <div className="mx-4 sm:mx-6 mb-2 mt-3 md:mx-3">
              {pendingOrders.map(order => (
                <button
                  key={order.orderNo}
                  onClick={() => navigate(`/order-pay?orderNo=${order.orderNo}&tierName=${encodeURIComponent(order.tierName)}&price=${order.price}&level=${order.memberLevel}`)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 text-[11px] hover:bg-amber-100 transition-colors mb-1"
                >
                  <FiAlertCircle size={14} className="shrink-0" />
                  <span className="flex-1 text-left truncate">待支付: {order.tierName}</span>
                  <span className="flex items-center gap-1 font-mono shrink-0">
                    <FiClock size={12} />
                    {fmtCountdown(order.expireSeconds)}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="flex md:flex-col overflow-x-auto no-scrollbar py-2 md:py-3">
            {MENU_ITEMS.map(item => {
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleMenuClick(item.id)}
                  className={`flex-shrink-0 md:w-full flex items-center px-4 sm:px-6 py-3 md:py-4 text-xs sm:text-sm transition-all relative ${
                    isActive 
                      ? 'text-blue-600 bg-blue-50 font-medium' 
                      : 'text-slate-600 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isActive && (
                    <motion.div 
                      layoutId="profileActiveNav" 
                      className="absolute left-0 right-0 md:right-auto bottom-0 md:bottom-0 md:top-0 md:w-1 h-[2px] md:h-auto bg-blue-600"
                    />
                  )}
                  <span className={`mr-2 sm:mr-4 text-base sm:text-lg transition-transform ${isActive ? 'scale-110' : ''}`}>
                    {item.icon}
                  </span>
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
      
      {/* 主内容区容器 */}
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex-1 bg-white p-4 sm:p-8 border border-slate-200/80 shadow-sm rounded-xl relative overflow-hidden min-h-[400px] sm:min-h-[600px]"
      >
        <div className="relative z-10">
          {activeMenu === 'account' && <AccountManager />}
          {activeMenu === 'subscription' && <SubscriptionManager />}
          {activeMenu === 'referral' && <ReferralManager />}
          {activeMenu === 'orders' && <OrdersPanel navigate={navigate} pendingOrders={pendingOrders} />}
          {activeMenu === 'help' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-8 bg-slate-50 rounded-xl border border-slate-200">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-700 mb-6">帮助中心</h2>
              <div className="space-y-4 text-slate-600">
                <p>1. 如何进行多平台比价？</p>
                <p>答：请先在"账号管理"中绑定并授权您的各平台账号，然后回到首页搜索商品即可同时获取各平台底价。</p>
                <div className="border-b border-slate-200 my-4"></div>
                <p>2. 机器人如何使用？</p>
                <p>答：点击右下角机器人图标，即可通过对话形式让AI助手帮您寻找最优采购方案。</p>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
      
      {/* 全局登录提醒弹窗 - 固定左下角 */}
      <AnimatePresence>
        {activeMenu === 'account' && showReminder && reminderList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-6 z-[9999] w-56 bg-white border border-orange-200 rounded-lg shadow-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-2.5 py-2 border-b border-slate-200">
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded bg-orange-50 flex items-center justify-center">
                  <FiAlertTriangle className="text-orange-500" size={10} />
                </div>
                <h3 className="text-slate-700 font-bold text-[10px]">登录提醒</h3>
              </div>
              <button onClick={() => setShowReminder(false)} className="p-0 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all">
                <FiX size={10} />
              </button>
            </div>

            <div className="px-2.5 py-2">
              <p className="text-slate-500 text-[9px] mb-1.5">以下{reminderList.length}个平台需重新登录：</p>
              <div className="flex flex-wrap gap-1">
                {reminderList.slice(0, 3).map((name) => (
                  <span key={name} className="inline-flex items-center gap-0.5 text-[9px] text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-200">
                    <FiAlertTriangle size={8} />
                    {name}
                  </span>
                ))}
                {reminderList.length > 3 && (
                  <span className="inline-flex items-center text-[9px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    +{reminderList.length - 3}
                  </span>
                )}
              </div>
            </div>

            <div className="px-2.5 pb-2 flex gap-1.5">
              <button onClick={() => setShowReminder(false)} className="flex-1 py-0.5 rounded text-[9px] font-medium text-slate-600 bg-slate-100 border border-slate-200 hover:bg-slate-200 transition-all">
                关闭
              </button>
              <button
                onClick={() => {
                  setShowReminder(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 py-0.5 rounded text-[9px] font-bold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-all"
              >
                去授权
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Profile;