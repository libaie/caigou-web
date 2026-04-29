/**
 * 修改说明：
 * 1. 将深色主题改为浅色主题
 * 2. 优化字体颜色，确保清晰可读
 * 3. 调整卡片样式，使用白色背景
 * 4. 修改按钮样式，使用蓝色主色调
 * 5. 调整状态标签颜色
 */

import React, { useState, useEffect, useCallback } from 'react';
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
  0: { label: '未支付', cls: 'bg-slate-100 text-slate-600' },
  1: { label: '已支付', cls: 'bg-emerald-50 text-emerald-600' },
  2: { label: '已取消', cls: 'bg-red-50 text-red-600' },
  3: { label: '支付中', cls: 'bg-amber-50 text-amber-600' },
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
    <div className="w-full relative z-10 pb-8 max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 flex items-center">
          <FiShoppingBag className="mr-3 text-blue-500" />
          我的订单
        </h1>
        <p className="text-slate-500 text-sm mt-1">查看和管理您的订阅订单</p>
      </motion.div>

      {/* 待支付订单 */}
      <div className="mb-8">
        <h2 className="text-sm font-medium text-slate-600 mb-4 flex items-center">
          <FiClock className="mr-2 text-amber-500" />
          待支付
          {pendingOrders.length > 0 && (
            <span className="ml-2 px-2 py-0.5 text-[10px] bg-amber-100 text-amber-600 rounded-full font-bold">
              {pendingOrders.length}
            </span>
          )}
        </h2>

        {pendingOrders.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
            <FiCheckCircle size={40} className="mx-auto text-slate-400 mb-3" />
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
                  className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 hover:border-amber-300 transition-all group shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-sm font-bold ${levelColor.text}`}>{order.tierName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-600 font-medium">
                          待支付
                        </span>
                      </div>
                      <div className="text-[12px] text-slate-500 font-mono truncate">#{order.orderNo}</div>
                      <div className="text-xl font-bold text-emerald-600 mt-1">
                        ¥{order.price.toFixed(2)}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* 倒计时 */}
                      <div className="flex items-center gap-1 font-mono text-sm font-bold text-amber-600">
                        <FiClock size={14} />
                        {fmt(order.expireSeconds)}
                      </div>

                      <button
                        onClick={() => navigate(`/order-pay?orderNo=${order.orderNo}&tierName=${encodeURIComponent(order.tierName)}&price=${order.price}&level=${order.memberLevel}`)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg shadow-sm hover:shadow-md transition-all hover:scale-105 active:scale-95 flex items-center"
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
        <h2 className="text-sm font-medium text-slate-600 mb-4 flex items-center">
          <FiCheckCircle className="mr-2 text-emerald-500" />
          已支付订单
          {historyTotal > 0 && (
            <span className="ml-2 text-slate-500">（共 {historyTotal} 条）</span>
          )}
        </h2>

        {loadingHistory ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
            <FiRefreshCw size={24} className="mx-auto text-blue-500 animate-spin mb-3" />
            <p className="text-slate-500 text-sm">加载中...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
            <p className="text-slate-500 text-sm">暂无已支付订单</p>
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
                    className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 transition-all shadow-sm"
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
                        <div className="text-lg font-bold text-emerald-600">
                          ¥{(order.tier?.price || 0).toFixed(2)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">{order.payTime || order.createTime}</div>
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
                  className="px-4 py-2 text-sm rounded-lg bg-white text-slate-600 border border-slate-200 disabled:opacity-30 hover:bg-slate-50 transition-colors"
                >
                  上一页
                </button>
                <span className="px-4 py-2 text-sm text-slate-600">
                  {page} / {Math.ceil(historyTotal / pageSize)}
                </span>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= Math.ceil(historyTotal / pageSize)}
                  className="px-4 py-2 text-sm rounded-lg bg-white text-slate-600 border border-slate-200 disabled:opacity-30 hover:bg-slate-50 transition-colors"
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