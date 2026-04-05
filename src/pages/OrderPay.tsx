import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiClock, FiCheckCircle, FiXCircle, FiArrowLeft, FiRefreshCw } from 'react-icons/fi';
import { apiGetSubscriptionList } from '../api';
import { useUser } from '../context/UserContext';
import { getLevelColor } from '../utils/levelColors';

/** 订单状态 */
type OrderStatus = 'pending' | 'paid' | 'expired' | 'unknown';

/** 格式化倒计时 → mm:ss */
const formatCountdown = (seconds: number): string => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const OrderPay: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useUser();

  const orderNo = searchParams.get('orderNo') || '';
  const tierName = searchParams.get('tierName') || '';
  const price = searchParams.get('price') || '';
  const memberLevel = Number(searchParams.get('level') || '0');

  const [status, setStatus] = useState<OrderStatus>('unknown');
  const [countdown, setCountdown] = useState(0); // 秒
  const [loading, setLoading] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const levelColor = getLevelColor(memberLevel);

  /** 停止倒计时 */
  const stopCountdown = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /** 查询订单状态 — 通过 /yy/subscription/myList?orderNo=xxx */
  const fetchStatus = useCallback(async (showLoading = true) => {
    if (!orderNo) return;
    try {
      if (showLoading) setLoading(true);
      const res = await apiGetSubscriptionList({ orderNo, pageSize: 1 });
      if (res.code === 200 && res.rows && res.rows.length > 0) {
        const order = res.rows[0];
        const payStatus = order.payStatus;
        if (payStatus === 1) {
          setStatus('paid');
          stopCountdown();
          refreshProfile();
        } else if (payStatus === 0 || payStatus === 2) {
          setStatus('expired');
          stopCountdown();
        } else {
          setStatus('pending');
          // 使用函数式更新获取最新 countdown 值
          setCountdown(prev => {
            if (prev <= 0) {
              const expireAt = new Date(order.payExpireTime).getTime();
              const remainSec = Math.max(0, Math.floor((expireAt - Date.now()) / 1000));
              return remainSec > 0 ? remainSec : 0;
            }
            return prev;
          });
        }
      } else {
        setStatus('unknown');
      }
    } catch {
      setStatus('unknown');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [orderNo, stopCountdown, refreshProfile]); // ❌ 移除 countdown

  /** 首次加载 */
  useEffect(() => {
    if (!orderNo) {
      navigate('/', { replace: true });
      return;
    }
    fetchStatus();
    return () => stopCountdown();
  }, [orderNo]); // eslint-disable-line react-hooks/exhaustive-deps

  /** 倒计时 tick */
  useEffect(() => {
    if (status !== 'pending' || countdown <= 0) return;

    intervalRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          stopCountdown();
          setStatus('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => stopCountdown();
  }, [status, countdown, stopCountdown]);

  /** 定时轮询支付状态（每 5 秒） */
  useEffect(() => {
    if (status !== 'pending') return;
    const pollId = setInterval(() => fetchStatus(false), 5000);
    return () => clearInterval(pollId);
  }, [status, fetchStatus]);

  // --- 渲染状态卡片 ---

  const renderStatusContent = () => {
    if (status === 'paid') {
      return (
        <div className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12 }}
            className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6"
          >
            <FiCheckCircle size={40} className="text-emerald-400" />
          </motion.div>
          <h2 className="text-2xl font-bold text-slate-100 mb-2">支付成功</h2>
          <p className="text-slate-400 mb-8">会员权益已生效，正在为您跳转...</p>
          <button
            onClick={() => navigate('/profile')}
            className="px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-900 font-bold rounded-xl shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:shadow-[0_0_30px_rgba(52,211,153,0.5)] transition-all hover:scale-105 active:scale-95"
          >
            前往个人中心
          </button>
        </div>
      );
    }

    if (status === 'expired') {
      return (
        <div className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12 }}
            className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6"
          >
            <FiXCircle size={40} className="text-red-400" />
          </motion.div>
          <h2 className="text-2xl font-bold text-slate-100 mb-2">订单已过期</h2>
          <p className="text-slate-400 mb-8">该订单因超时未支付已失效，请重新下单</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/profile')}
              className="px-6 py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-medium rounded-xl border border-white/10 transition-all"
            >
              返回个人中心
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-900 font-bold rounded-xl shadow-[0_0_15px_rgba(0,240,255,0.3)] hover:shadow-[0_0_25px_rgba(0,240,255,0.5)] transition-all hover:scale-105 active:scale-95"
            >
              重新订阅
            </button>
          </div>
        </div>
      );
    }

    // pending / unknown
    return (
      <div className="text-center">
        {/* 倒计时环 */}
        <div className="relative w-32 h-32 mx-auto mb-8">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60" cy="60" r="54"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="8"
            />
            <circle
              cx="60" cy="60" r="54"
              fill="none"
              stroke="url(#countdown-gradient)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 54}`}
              strokeDashoffset={`${2 * Math.PI * 54 * (1 - countdown / (30 * 60))}`}
              className="transition-all duration-1000"
            />
            <defs>
              <linearGradient id="countdown-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <FiClock size={20} className="text-cyan-400 mb-1" />
            <span className="text-2xl font-mono font-bold text-slate-100">
              {formatCountdown(countdown)}
            </span>
          </div>
        </div>

        <h2 className="text-xl font-bold text-slate-100 mb-2">等待支付</h2>
        <p className="text-slate-400 text-sm mb-6">
          请在 <span className="text-cyan-400 font-bold">{formatCountdown(countdown)}</span> 内完成支付，超时订单将自动失效
        </p>

        {/* 订单信息 */}
        <div className="bg-slate-800/60 rounded-xl border border-white/5 p-5 text-left mb-6 max-w-xs mx-auto">
          <div className="flex justify-between items-center mb-3">
            <span className="text-slate-500 text-sm">订单号</span>
            <span className="text-slate-300 text-sm font-mono">{orderNo}</span>
          </div>
          <div className="flex justify-between items-center mb-3">
            <span className="text-slate-500 text-sm">套餐</span>
            <span className={`font-bold text-sm ${levelColor.text}`}>{tierName || '会员套餐'}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500 text-sm">金额</span>
            <span className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">
              ¥{price || '0.00'}
            </span>
          </div>
        </div>

        <p className="text-slate-500 text-xs mb-4">
          页面每 5 秒自动检测支付状态
        </p>

        <div className="flex gap-3 justify-center">
          <button
            onClick={() => fetchStatus(true)}
            disabled={loading}
            className="px-6 py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-medium rounded-xl border border-white/10 transition-all flex items-center disabled:opacity-50"
          >
            <FiRefreshCw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            刷新状态
          </button>
          <button
            onClick={() => navigate('/profile')}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-900 font-bold rounded-xl shadow-[0_0_15px_rgba(0,240,255,0.3)] hover:shadow-[0_0_25px_rgba(0,240,255,0.5)] transition-all hover:scale-105 active:scale-95"
          >
            已完成支付
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-panel w-full max-w-md p-8 sm:p-10 rounded-2xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.5)] relative overflow-hidden"
      >
        {/* 氛围光晕 */}
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-cyan-500/20 rounded-full blur-[60px] pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-purple-500/20 rounded-full blur-[60px] pointer-events-none" />

        {/* 返回按钮 */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 text-slate-400 hover:text-slate-200 transition-colors flex items-center text-sm z-10"
        >
          <FiArrowLeft size={16} className="mr-1" />
          返回
        </button>

        <div className="relative z-10 pt-6">
          {renderStatusContent()}
        </div>
      </motion.div>
    </div>
  );
};

export default OrderPay;
