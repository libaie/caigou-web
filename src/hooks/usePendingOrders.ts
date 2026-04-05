import { useState, useEffect, useCallback, useRef } from 'react';
import { apiGetSubscriptionList } from '../api';
import { useAuth } from './useAuth';

/** 待支付订单摘要（从 SubscriptionOrder 提取） */
export interface PendingOrder {
  orderNo: string;
  tierName: string;
  price: number;
  expireSeconds: number;
  memberLevel: number;
  subId: number;
}

/**
 * 获取用户待支付订单列表，带轮询 + 每秒倒计时。
 * - 仅在已登录时拉取
 * - 每 30 秒从服务端刷新一次
 * - 每秒本地自减一次，倒计时动效流畅
 */
export function usePendingOrders() {
  const [orders, setOrders] = useState<PendingOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();
  const expireAtRef = useRef<Map<string, number>>(new Map()); // orderNo → expireAt (ms)

  /** 从服务端拉取 */
  const fetch = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      expireAtRef.current.clear();
      return;
    }
    try {
      setLoading(true);
      const res = await apiGetSubscriptionList({ payStatus: 3, pageSize: 50 });
      if (res.code === 200 && Array.isArray(res.rows)) {
        const now = Date.now();
        const expireMap = new Map<string, number>();
        const pending: PendingOrder[] = [];

        for (const o of res.rows) {
          const expireAt = new Date(o.payExpireTime).getTime();
          if (expireAt <= now) continue; // 已过期
          expireMap.set(o.orderNo, expireAt);
          pending.push({
            orderNo: o.orderNo,
            tierName: o.tier?.cardTitle || o.tier?.tierName || '会员套餐',
            price: o.tier?.price || 0,
            expireSeconds: Math.max(0, Math.floor((expireAt - now) / 1000)),
            memberLevel: o.tier?.memberLevel || 0,
            subId: o.subId,
          });
        }

        expireAtRef.current = expireMap;
        setOrders(pending);
      }
    } catch {
      // 静默失败
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  /** 每 30 秒服务端刷新 */
  useEffect(() => {
    fetch();
    const timer = setInterval(fetch, 30_000);
    return () => clearInterval(timer);
  }, [fetch]);

  /** 每秒本地自减倒计时 */
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setOrders(prev =>
        prev
          .map(o => ({
            ...o,
            expireSeconds: Math.max(0, Math.floor((expireAtRef.current.get(o.orderNo)! - now) / 1000)),
          }))
          .filter(o => o.expireSeconds > 0)
      );
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return { orders, loading, refresh: fetch };
}
