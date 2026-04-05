import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FiInfo, FiLink, FiCheckCircle, FiXCircle, FiRefreshCw, FiExternalLink, FiAlertTriangle, FiLogOut } from 'react-icons/fi';
import { EXT_ACTIONS } from '../ts/constants';
import type { PlatformWithStatus } from '../context/PlatformContext';
import { apiSyncPlatformToken, apiUnbindPlatform } from '../api';
import { toast } from './Toast';
import { usePlatform } from '../context/PlatformContext';
import type { TransformInfo } from '@dnd-kit/core';
import SimpleConfirmModal from './SimpleConfirmModal';

/** 修正拖拽偏移：X 轴 -400, Y 轴 -80 */
const fixOffsetModifier = ({ transform }: TransformInfo) => {
  return {
    ...transform,
    x: transform.x - 400,
    y: transform.y - 80,
  };
};

/** localStorage key */
const ORDER_KEY = 'platform_card_order_v1';

function loadOrder(): string[] | null {
  try {
    const raw = localStorage.getItem(ORDER_KEY);
    if (raw) return JSON.parse(raw) as string[];
  } catch {}
  return null;
}

function saveOrder(ids: string[]) {
  try { localStorage.setItem(ORDER_KEY, JSON.stringify(ids)); } catch {}
}

// ==========================================
// 卡片纯内容（无 sortable 逻辑，用于 Overlay）
// ==========================================
const CardContent: React.FC<{
  platform: PlatformWithStatus;
  onOpenLogin: (p: PlatformWithStatus) => void;
  onLogout?: (p: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => void;
  onUnbind?: (p: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ platform, onOpenLogin, onLogout, onUnbind }) => (
  <div className="glass-panel p-6 flex flex-col relative group transition-shadow duration-300 hover:border-cyan-500/40 hover:shadow-[0_0_30px_rgba(0,240,255,0.15)]">
    {/* 拖拽手柄 */}
    <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity text-slate-500">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-slate-500">
        <circle cx="5" cy="3" r="1.5" /><circle cx="11" cy="3" r="1.5" />
        <circle cx="5" cy="8" r="1.5" /><circle cx="11" cy="8" r="1.5" />
        <circle cx="5" cy="13" r="1.5" /><circle cx="11" cy="13" r="1.5" />
      </svg>
    </div>

    {/* 平台名称 + 绑定状态标签 */}
    <div className="flex justify-between items-start mb-6 relative z-10">
      <div className="flex items-center">
        <div className="w-10 h-10 rounded-lg bg-slate-800/80 border border-white/10 flex items-center justify-center mr-3 shadow-inner overflow-hidden">
          {platform.platformLogoUrl ? (
            <img src={platform.platformLogoUrl} alt={platform.platformName} className="w-full h-full object-contain p-1" />
          ) : (
            <FiLink className={platform.bindStatus === 1 ? "text-cyan-400" : "text-slate-500"} size={18} />
          )}
        </div>
        <h4 className="font-bold text-slate-100 text-lg tracking-wide">{platform.platformName}</h4>
      </div>
      {platform.bindStatus === 1 ? (
        <span className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs px-2.5 py-1 rounded-md shadow-[0_0_10px_rgba(0,240,255,0.15)]">已授权</span>
      ) : (
        <span className="bg-slate-600/30 border border-slate-500/30 text-slate-400 text-xs px-2.5 py-1 rounded-md">未授权</span>
      )}
    </div>

    {/* 登录状态 */}
    <div className="flex items-center text-sm text-slate-400 mb-6 bg-slate-900/50 rounded-lg p-3 border border-white/5 relative z-10">
      <span className="mr-3 font-medium">登录状态:</span>
      {platform.bindStatus === 0 ? (
        <span className="flex items-center text-slate-500 font-bold text-xs"><FiXCircle className="mr-1.5" /> 未绑定，请先授权</span>
      ) : platform.loginStatus === 1 ? (
        <span className="flex items-center text-emerald-400 font-bold text-xs"><FiCheckCircle className="mr-1.5" /> 已登录</span>
      ) : (
        <span className="flex items-center text-orange-400 font-bold text-xs"><FiAlertTriangle className="mr-1.5" /> 未登录</span>
      )}
    </div>

    {/* 附加信息 */}
    {platform.bindStatus === 1 && platform.loginStatus === 1 && (
      <div className="text-xs text-slate-500 mb-6 space-y-1">
        {platform.platformNickname && <p>平台账号：{platform.platformNickname}</p>}
        {platform.lastLoginTime && <p>最后活跃：{platform.lastLoginTime}</p>}
      </div>
    )}
    {platform.bindStatus === 1 && platform.loginStatus === 0 && (
      <div className="text-xs text-slate-500 mb-6">
        <p className="text-orange-400/80">登录已失效，请重新登录以恢复连接</p>
      </div>
    )}
    {platform.bindStatus === 0 && (
      <div className="text-xs text-slate-500 mb-6">
        <p className="text-slate-500/80">尚未绑定该平台，请先授权登录</p>
      </div>
    )}

    {/* 底部按钮 */}
    <div className="mt-auto flex justify-between items-center pt-5 border-t border-white/10 relative z-10" onClick={(e) => e.stopPropagation()}>
      {platform.bindStatus === 1 ? (
        <div className="flex space-x-3 w-full">
          {platform.loginStatus === 1 ? (
            <button 
              onClick={(e) => onLogout?.(platform, e)} 
              className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-300 border glass-button bg-slate-500/10 text-slate-300 border-slate-500/30 hover:bg-slate-500/20 hover:shadow-[0_0_15px_rgba(148,163,184,0.3)]"
            >
              <FiLogOut className="inline mr-1" size={14} />退出登录
            </button>
          ) : (
            <button 
              onClick={() => onOpenLogin(platform)} 
              className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-300 border glass-button border-orange-500/40 text-orange-400 hover:bg-orange-500/20 hover:shadow-[0_0_20px_rgba(249,115,22,0.4)]"
            >
              <FiExternalLink className="inline mr-1" size={14} />去登录
            </button>
          )}
          <button 
            onClick={(e) => onUnbind?.(platform, e)} 
            className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-300 border glass-button bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)]"
          >
            <FiXCircle className="inline mr-1" size={14} />取消授权
          </button>
        </div>
      ) : (
        <div className="flex w-full">
          <button 
            onClick={() => onOpenLogin(platform)} 
            className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-300 border glass-button border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/20 hover:shadow-[0_0_20px_rgba(0,240,255,0.4)]"
          >
            <FiExternalLink className="inline mr-1" size={14} />去授权
          </button>
        </div>
      )}
    </div>
  </div>
);

// ==========================================
// 可排序卡片（有 sortable 逻辑）
// ==========================================
const SortableCard: React.FC<{
  platform: PlatformWithStatus;
  onOpenLogin: (p: PlatformWithStatus) => void;
  onLogout?: (p: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => void;
  onUnbind?: (p: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ platform, onOpenLogin, onLogout, onUnbind }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(platform.pId) });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    visibility: isDragging ? 'hidden' : 'visible',
    opacity: isDragging ? 0 : 1,
    cursor: 'grab',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab active:cursor-grabbing"
    >
      <CardContent 
        platform={platform} 
        onOpenLogin={onOpenLogin} 
        onLogout={onLogout} 
        onUnbind={onUnbind}
      />
    </div>
  );
};

// ==========================================
// 主组件
// ==========================================
export const AccountManager: React.FC = () => {
  const { platforms, loading, updatePlatform, refreshPlatforms } = usePlatform();

  const [savedOrder, setSavedOrder] = useState<string[] | null>(null);
  useEffect(() => { if (savedOrder === null) setSavedOrder(loadOrder()); }, [savedOrder]);

  // 当前排序
  const [activeOrder, setActiveOrder] = useState<string[] | null>(null);
  useEffect(() => { setActiveOrder(savedOrder); }, [savedOrder]);

  // 拖拽中
  const [activePlatform, setActivePlatform] = useState<PlatformWithStatus | null>(null);
  
  // 确认弹窗状态 - 存储按钮的 DOMRect（让弹窗自己计算精确位置）
  const [logoutConfirm, setLogoutConfirm] = useState<{ platform: PlatformWithStatus; rect: DOMRect } | null>(null);
  const [unbindConfirm, setUnbindConfirm] = useState<{ platform: PlatformWithStatus; rect: DOMRect } | null>(null);
  const [tokenClearConfirm, setTokenClearConfirm] = useState<{ platform: PlatformWithStatus; rect: DOMRect } | null>(null);

  /** 排序后的平台列表 */
  const sorted: PlatformWithStatus[] = useMemo(() => {
    const order = activeOrder;
    if (!order) return platforms;
    return [...platforms].sort((a, b) => {
      const ai = order.indexOf(String(a.pId));
      const bi = order.indexOf(String(b.pId));
      if (ai === -1 && bi === -1) return 0;
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }, [platforms, activeOrder]);

  /** dnd-kit sensors */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // ---- 事件 ----
  const handleMessage = useCallback(async (event: MessageEvent) => {
    const data = event.data;
    if (data.source !== "EXTENSION_BACKGROUND") return;

    if (data.action === "PLATFORM_READY" && data.platform) {
      const platformId = parseInt(data.platform) || 0;
      const platformName = data.platformName || data.platform;
      const token = data.token;
      // 同步更新最后活跃时间（北京时间）
      const now = new Date();
      const lastLoginTime = new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(now).replace(/\//g, '-');
      updatePlatform(platformId, { loginStatus: 1, bindStatus: 1, lastLoginTime });
      if (token) {
        try {
          const expireTime = new Date(Date.now() + 2 * 60 * 60 * 1000);
          const tokenExpireTime = expireTime.toISOString().slice(0, 19).replace('T', ' ');
          await apiSyncPlatformToken(platformId, token, tokenExpireTime, 1);
        } catch (err) { console.error(`[平台绑定] Token 同步失败:`, err); }
      }
      toast.success(`${platformName} 已登录成功`);
    }

    if (data.action === "PLATFORM_DISCONNECTED" && data.platform) {
      const platformId = parseInt(data.platform) || 0;
      updatePlatform(platformId, { loginStatus: 0 });
      toast.info(`平台 ${platformId} 已退出登录`);
    }
  }, [updatePlatform]);

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  const sendCommand = useCallback((_a: string, _p?: Record<string, unknown>) => {
    window.postMessage({ source: "WEB_DASHBOARD", action: _a, ...(_p || {}) }, "*");
  }, []);

  const handleOpenLogin = useCallback((p: PlatformWithStatus) => {
    sendCommand(EXT_ACTIONS.OPEN_LOGIN_TAB, {
      platformId: p.pId.toString(),
      platformName: p.platformName,
      loginUrl: p.platformLoginUrl,
      homeUrl: p.platformHomeUrl || '',
      tokenKey: p.tokenKey || '',
      tokenStorageType: p.tokenStorageType || 'cookie',
      tokenDomain: p.tokenDomain || ''
    });
  }, [sendCommand]);

  // 退出登录：保存按钮 rect（让弹窗自己计算）
  const handleLogout = useCallback((p: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setLogoutConfirm({ platform: p, rect });
  }, []);

  // 确认退出登录（打开二级弹窗）
  const confirmLogout = useCallback(() => {
    if (!logoutConfirm) return;
    
    const { platform, rect } = logoutConfirm;
    setLogoutConfirm(null);
    
    setTimeout(() => {
      setTokenClearConfirm({ platform, rect });
    }, 300);
  }, [logoutConfirm]);

  // 确认删除 token
  const confirmTokenClear = useCallback(() => {
    if (!tokenClearConfirm) return;
    
    const { platform } = tokenClearConfirm;
    setTokenClearConfirm(null);
    
    setTimeout(() => {
      sendCommand(EXT_ACTIONS.CLEAR_TOKEN, { platformId: platform.pId });
      updatePlatform(platform.pId, { loginStatus: 0 });
      apiSyncPlatformToken(platform.pId, null, null, 0).catch(() => {}); // ✅ 修复：传 null 而不是 ''
      toast.success(`${platform.platformName} 已退出登录，本地 token 已删除`);
    }, 0);
  }, [tokenClearConfirm, updatePlatform, sendCommand]);

  // 取消删除 token
  const cancelTokenClear = useCallback(() => {
    if (!tokenClearConfirm) return;
    
    const { platform } = tokenClearConfirm;
    setTokenClearConfirm(null);
    
    setTimeout(() => {
      updatePlatform(platform.pId, { loginStatus: 0 });
      apiSyncPlatformToken(platform.pId, null, null, 0).catch(() => {}); // ✅ 修复：传 null 而不是 ''
      toast.success(`${platform.platformName} 已退出登录`);
    }, 0);
  }, [tokenClearConfirm, updatePlatform]);

  // 取消授权：保存按钮 rect
  const handleUnbind = useCallback((p: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setUnbindConfirm({ platform: p, rect });
  }, []);

  const confirmUnbind = useCallback(() => {
    if (!unbindConfirm) return;

    const { platform } = unbindConfirm;
    setUnbindConfirm(null);
    
    setTimeout(() => {
      apiUnbindPlatform(platform.pId)
        .then(() => {
          updatePlatform(platform.pId, { bindStatus: 0, loginStatus: 0 });
          toast.success(`已取消对 ${platform.platformName} 的授权`);
        })
        .catch((err) => {
          console.error('[取消授权] 失败:', err);
          toast.error('取消授权失败，请重试');
        });
    }, 0);
  }, [unbindConfirm, updatePlatform]);

  /** 拖拽开始 */
  const handleDragStart = ({ active }: DragStartEvent) => {
    const p = platforms.find(p => String(p.pId) === active.id);
    setActivePlatform(p ?? null);
  };

  /** 拖拽结束 */
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActivePlatform(null);
    if (!over || active.id === over.id) return;
    
    const current = activeOrder ?? platforms.map(p => String(p.pId));
    const oldIndex = current.indexOf(active.id as string);
    const newIndex = current.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;

    const newArr = arrayMove(current, oldIndex, newIndex);
    setActiveOrder(newArr);
    setSavedOrder(newArr);
    saveOrder(newArr);
    toast.success('排序已保存');
  };

  // dnd-kit IDs
  const ids = useMemo(() => sorted.map(p => String(p.pId)), [sorted]);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
        {/* 提示卡片 */}
        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-5 mb-8 flex items-start shadow-[0_0_15px_rgba(0,240,255,0.1)] backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/20 blur-[30px] rounded-full pointer-events-none" />
          <div className="text-cyan-400 mt-0.5 mr-4 bg-cyan-500/10 p-2 rounded-lg"><FiInfo size={20} /></div>
          <div className="relative z-10">
            <h3 className="text-cyan-300 font-bold mb-1 tracking-wide">数据渠道说明</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              请先绑定并授权至少一个目标平台的数据接口。
              <br />
              <strong className="text-cyan-300">授权</strong>：建立账号关联，获得平台访问权限
              <br />
              <strong className="text-cyan-300">登录</strong>：保持在线状态，确保可实时进行比价
            </p>
          </div>
        </div>

        {/* 拖拽提示 */}
        <div className="flex items-center gap-2 mb-4 px-1">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-slate-400">
            <circle cx="5" cy="3" r="1.5" /><circle cx="11" cy="3" r="1.5" />
            <circle cx="5" cy="8" r="1.5" /><circle cx="11" cy="8" r="1.5" />
            <circle cx="5" cy="13" r="1.5" /><circle cx="11" cy="13" r="1.5" />
          </svg>
          <span className="text-slate-400 text-sm">拖拽平台卡片可调整排列顺序</span>
        </div>

        {/* 平台卡片网格 */}
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full py-20 flex justify-center items-center">
                <FiRefreshCw className="animate-spin text-cyan-400 mr-3" size={24} />
                <span className="text-slate-400">正在同步平台授权状态...</span>
              </div>
            ) : sorted.map((p) => (
              <SortableCard 
                key={String(p.pId)} 
                platform={p} 
                onOpenLogin={handleOpenLogin} 
                onLogout={handleLogout} 
                onUnbind={handleUnbind}
              />
            ))}
          </div>
        </SortableContext>
      </motion.div>

      {/* 拖拽中的浮动卡片（Ghost）- 使用 modifiers 修正偏移 */}
      <DragOverlay adjustScale={false} modifiers={[fixOffsetModifier]}>
        {activePlatform ? (
          <div className="max-sm w-full shadow-2xl shadow-cyan-500/20 opacity-90" style={{ margin: 0 }}>
            <CardContent 
              platform={activePlatform} 
              onOpenLogin={handleOpenLogin} 
              onLogout={handleLogout} 
              onUnbind={handleUnbind}
            />
          </div>
        ) : null}
      </DragOverlay>

      {/* 退出登录确认弹窗 */}
      <SimpleConfirmModal
        open={!!logoutConfirm}
        title="退出登录"
        message={`确定要退出 ${logoutConfirm?.platform.platformName || ''} 的登录吗？`}
        confirmText="退出"
        cancelText="取消"
        variant="danger"
        buttonRect={logoutConfirm?.rect ?? null}
        onConfirm={confirmLogout}
        onCancel={() => setLogoutConfirm(null)}
      />

      {/* 删除 token 确认弹窗（美化） */}
      <SimpleConfirmModal
        open={!!tokenClearConfirm}
        title="清除本地缓存"
        message={`退出后，是否同时删除插件本地保存的 token？\n选择"删除"将清除插件缓存，下次访问需要重新授权。`}
        confirmText="删除并退出"
        cancelText="仅退出"
        variant="warning"
        buttonRect={tokenClearConfirm?.rect ?? null}
        onConfirm={confirmTokenClear}
        onCancel={cancelTokenClear}
      />

      {/* 取消授权确认弹窗 */}
      <SimpleConfirmModal
        open={!!unbindConfirm}
        title="取消授权"
        message={`确定要取消对 ${unbindConfirm?.platform.platformName || ''} 的授权吗？\n取消后将无法使用该平台的比价功能。`}
        confirmText="取消授权"
        cancelText="保持"
        variant="danger"
        buttonRect={unbindConfirm?.rect ?? null}
        onConfirm={confirmUnbind}
        onCancel={() => setUnbindConfirm(null)}
      />
    </DndContext>
  );
}

export default AccountManager;
