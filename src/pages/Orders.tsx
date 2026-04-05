import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { FiClock, FiShoppingBag, FiArrowRight, FiCheckCircle, FiRefreshCw } from 'react-icons/fi';
import { apiGetSubscriptionList } from '../api';
import { getLevelColor } from '../utils/levelColors';
import type { SubscriptionOrder } from '../api/types';

/** 待支付订单（从 usePendingOrders 传入） */
export interface PendingOrder {
  orderNo: string;
  tierName: string;
  price: number;
  expireSeconds: number;
  memberLevel: number;
  subId: number;
}

/** 格式化倒计时 */
const fmt = (s: number) => {
  if (s <= 0) return '00:00';
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
};

const PAY_STATUS_LABEL: Record<number, { label: string; cls: string }> = {
  0: { label: '未支付', cls: 'bg-slate-500/15 text-slate-400' },
  1: { label: '已支付', cls: 'bg-emerald-500/15 text-emerald-400' },
  2: { label: '已取消', cls: 'bg-red-500/15 text-red-400' },
  3: { label: '支付中', cls: 'bg-amber-500/15 text-amber-400' },
};

interface OrdersPanelProps {
  navigate: (path: string) => void;
  pendingOrders: PendingOrder[]; // 从父组件传入
}

const OrdersPanel: React.FC<OrdersPanelProps> = ({ navigate, pendingOrders }) => {
  const [history, setHistory] = useState<SubscriptionOrder[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fetchHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const res = await apiGetSubscriptionList({
        pageNum: page,
        pageSize,
        payStatus: 1, // 已支付
      });
      if (res.code === 200) {
        setHistory(res.rows || []);
        setHistoryTotal(res.total || 0);
      }
    } catch {
      // 静默失败
    } finally {
      setLoadingHistory(false);
    }
  }, [page, pageSize]);

  // 首次加载 + page 变化时获取
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="w-full relative z-10 pb-20 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 flex items-center">
          <FiShoppingBag className="mr-3 text-cyan-400" />
          我的订单
        </h1>
        <p className="text-slate-500 text-sm mt-1">查看和管理您的订阅订单</p>
      </motion.div>

      {/* 待支付订单 */}
      <div className="mb-8">
        <h2 className="text-sm font-medium text-slate-400 mb-4 flex items-center">
          <FiClock className="mr-2 text-amber-400" />
          待支付
          {pendingOrders.length > 0 && (
            <span className="ml-2 px-2 py-0.5 text-[10px] bg-amber-500/20 text-amber-400 rounded-full font-bold">
              {pendingOrders.length}
            </span>
          )}
        </h2>

        {pendingOrders.length === 0 ? (
          <div className="glass-panel p-8 rounded-2xl border border-white/10 text-center">
            <FiCheckCircle size={40} className="mx-auto text-slate-600 mb-3" />
            <p className="text-slate-500">暂无待支付订单</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingOrders.map((order, i) => {
              const levelColor = getLevelColor(order.memberLevel);
              return (
                <motion.div
                  key={order.orderNo}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-panel p-4 sm:p-5 rounded-2xl border border-white/10 hover:border-amber-500/30 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-sm font-bold ${levelColor.text}`}>{order.tierName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-medium">
                          待支付
                        </span>
                      </div>
                      <div className="text-[12px] text-slate-500 font-mono truncate">#{order.orderNo}</div>
                      <div className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400 mt-1">
                        ¥{order.price.toFixed(2)}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* 倒计时 */}
                      <div className="flex items-center gap-1 font-mono text-sm font-bold text-amber-400">
                        <FiClock size={14} />
                        {fmt(order.expireSeconds)}
                      </div>

                      <button
                        onClick={() => navigate(`/order-pay?orderNo=${order.orderNo}&tierName=${encodeURIComponent(order.tierName)}&price=${order.price}&level=${order.memberLevel}`)}
                        className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-900 text-sm font-bold rounded-xl shadow-[0_0_15px_rgba(0,240,255,0.2)] hover:shadow-[0_0_25px_rgba(0,240,255,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center"
                      >
                        去支付 <FiArrowRight size={14} className="ml-1" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* 历史订单（已支付） */}
      <div>
        <h2 className="text-sm font-medium text-slate-400 mb-4 flex items-center">
          <FiCheckCircle className="mr-2 text-emerald-400" />
          已支付订单
          {historyTotal > 0 && (
            <span className="ml-2 text-slate-600">（共 {historyTotal} 条）</span>
          )}
        </h2>

        {loadingHistory ? (
          <div className="glass-panel p-8 rounded-2xl border border-white/10 text-center">
            <FiRefreshCw size={24} className="mx-auto text-cyan-400 animate-spin mb-3" />
            <p className="text-slate-500 text-sm">加载中...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="glass-panel p-8 rounded-2xl border border-white/10 text-center">
            <p className="text-slate-600 text-sm">暂无已支付订单</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {history.map((order, i) => {
                const levelColor = getLevelColor(order.tier?.memberLevel || 0);
                const statusInfo = PAY_STATUS_LABEL[order.payStatus] || PAY_STATUS_LABEL[0];
                return (
                  <motion.div
                    key={order.subId}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="glass-panel p-4 sm:p-5 rounded-2xl border border-white/10 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-sm font-bold ${levelColor.text}`}>{order.tier?.cardTitle || order.tier?.tierName || '会员套餐'}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <div className="text-[12px] text-slate-500 font-mono truncate">#{order.orderNo}</div>
                        <div className="text-xs text-slate-600 mt-1">
                          {order.startTime} ~ {order.endTime}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">
                          ¥{(order.tier?.price || 0).toFixed(2)}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1">{order.payTime || order.createTime}</div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* 分页 */}
            {historyTotal > pageSize && (
              <div className="flex justify-center gap-2 mt-6">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-4 py-2 text-sm rounded-lg bg-white/5 text-slate-400 border border-white/10 disabled:opacity-30 hover:bg-white/10 transition-colors"
                >
                  上一页
                </button>
                <span className="px-4 py-2 text-sm text-slate-500">
                  {page} / {Math.ceil(historyTotal / pageSize)}
                </span>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= Math.ceil(historyTotal / pageSize)}
                  className="px-4 py-2 text-sm rounded-lg bg-white/5 text-slate-400 border border-white/10 disabled:opacity-30 hover:bg-white/10 transition-colors"
                >
                  下一页
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export { OrdersPanel };
export default OrdersPanel;
