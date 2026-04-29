/**
 * 修改说明：
 * 1. 将深色玻璃面板改为浅色卡片样式 bg-white
 * 2. 调整文字颜色，确保在浅色背景上清晰可读
 * 3. 修改背景颜色，使用浅色背景
 * 4. 调整边框颜色，使用更明显的边框
 * 5. 修改按钮样式，使其与浅色主题协调
 * 6. 修复登录状态区域的文字颜色
 */

import React, { useState, useEffect, useCallback } from 'react';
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
import { FiInfo, FiLink, FiCheckCircle, FiXCircle, FiExternalLink, FiAlertTriangle, FiLogOut } from 'react-icons/fi';
import { EXT_ACTIONS } from '../ts/constants';
import type { PlatformWithStatus } from '../context/PlatformContext';
import { apiSyncPlatformToken, apiUnbindPlatform } from '../api';
import { toast } from './Toast';
import { usePlatform } from '../context/PlatformContext';
import SimpleConfirmModal from './SimpleConfirmModal';
import { useExtension, useExtensionListener } from '../hooks/useExtension';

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
  <div className="bg-white p-6 flex flex-col relative group transition-shadow duration-300 hover:border-blue-300 hover:shadow-md rounded-xl border border-gray-200/80">
    {/* 拖拽手柄 */}
    <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-gray-400">
        <circle cx="5" cy="3" r="1.5" /><circle cx="11" cy="3" r="1.5" />
        <circle cx="5" cy="8" r="1.5" /><circle cx="11" cy="8" r="1.5" />
        <circle cx="5" cy="13" r="1.5" /><circle cx="11" cy="13" r="1.5" />
      </svg>
    </div>

    {/* 平台名称 + 绑定状态标签 */}
    <div className="flex justify-between items-start mb-6 relative z-10">
      <div className="flex items-center">
        <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center mr-3 shadow-sm overflow-hidden">
          {platform.platformLogoUrl ? (
            <img src={platform.platformLogoUrl} alt={platform.platformName} className="w-full h-full object-contain p-1" />
          ) : (
            <FiLink className={platform.bindStatus === 1 ? "text-blue-500" : "text-gray-400"} size={18} />
          )}
        </div>
        <h4 className="font-bold text-gray-800 text-lg tracking-wide">{platform.platformName}</h4>
      </div>
      {platform.bindStatus === 1 ? (
        <span className="bg-blue-50 border border-blue-200 text-blue-600 text-xs px-2.5 py-1 rounded-md">已授权</span>
      ) : (
        <span className="bg-gray-100 border border-gray-200 text-gray-500 text-xs px-2.5 py-1 rounded-md">未授权</span>
      )}
    </div>

    {/* 登录状态 */}
    <div className="flex items-center text-sm text-gray-600 mb-6 bg-gray-50 rounded-lg p-3 border border-gray-200 relative z-10">
      <span className="mr-3 font-medium">登录状态:</span>
      {platform.bindStatus === 0 ? (
        <span className="flex items-center text-gray-500 font-bold text-xs"><FiXCircle className="mr-1.5" /> 未绑定，请先授权</span>
      ) : platform.loginStatus === 1 ? (
        <span className="flex items-center text-emerald-600 font-bold text-xs"><FiCheckCircle className="mr-1.5" /> 已登录</span>
      ) : (
        <span className="flex items-center text-orange-600 font-bold text-xs"><FiAlertTriangle className="mr-1.5" /> 未登录</span>
      )}
    </div>

    {/* 附加信息 */}
    {platform.bindStatus === 1 && platform.loginStatus === 1 && (
      <div className="text-xs text-gray-500 mb-6 space-y-1">
        {platform.platformNickname && <p>平台账号：{platform.platformNickname}</p>}
        {platform.lastLoginTime && <p>最后活跃：{platform.lastLoginTime}</p>}
      </div>
    )}
    {platform.bindStatus === 1 && platform.loginStatus === 0 && (
      <div className="text-xs text-gray-500 mb-6">
        <p className="text-orange-600">登录已失效，请重新登录以恢复连接</p>
      </div>
    )}
    {platform.bindStatus === 0 && (
      <div className="text-xs text-gray-500 mb-6">
        <p className="text-gray-500">尚未绑定该平台，请先授权登录</p>
      </div>
    )}

    {/* 底部按钮 */}
    <div className="mt-auto flex justify-between items-center pt-5 border-t border-gray-200 relative z-10" onClick={(e) => e.stopPropagation()}>
      {platform.bindStatus === 1 ? (
        <div className="flex space-x-3 w-full">
          {platform.loginStatus === 1 ? (
            <button 
              onClick={(e) => onLogout?.(platform, e)} 
              className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 border bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
            >
              <FiLogOut className="inline mr-1" size={14} />退出登录
            </button>
          ) : (
            <button 
              onClick={() => onOpenLogin(platform)} 
              className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 border bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100"
            >
              <FiExternalLink className="inline mr-1" size={14} />去登录
            </button>
          )}
          <button 
            onClick={(e) => onUnbind?.(platform, e)} 
            className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 border bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
          >
            <FiXCircle className="inline mr-1" size={14} />取消授权
          </button>
        </div>
      ) : (
        <div className="flex w-full">
          <button 
            onClick={() => onOpenLogin(platform)} 
            className="flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 border bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100"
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
  const { platforms, loading, updatePlatform } = usePlatform();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [orderedPlatforms, setOrderedPlatforms] = useState<PlatformWithStatus[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformWithStatus | null>(null);
  const [confirmAction, setConfirmAction] = useState<'logout' | 'unbind' | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // 加载排序
  useEffect(() => {
    if (platforms.length > 0) {
      const savedOrder = loadOrder();
      if (savedOrder && savedOrder.length === platforms.length) {
        const ordered = savedOrder
          .map(id => platforms.find(p => String(p.pId) === id))
          .filter((p): p is PlatformWithStatus => p !== undefined);
        if (ordered.length === platforms.length) {
          setOrderedPlatforms(ordered);
          return;
        }
      }
      setOrderedPlatforms(platforms);
    }
  }, [platforms]);

  // 获取 sendToExtension 函数
  const { sendToExtension } = useExtension();

  // 监听扩展消息 - 平台登录成功
  useExtensionListener('PLATFORM_READY', async (data) => {
    if (data.platform) {
      console.log('[AccountManager] 收到 PLATFORM_READY:', data);
      
      // 先更新本地状态
      updatePlatform(Number(data.platform), { 
        loginStatus: 1, 
        bindStatus: 1 
      });
      
      // 同步 Token 到后端
      try {
        const res = await apiSyncPlatformToken(
          Number(data.platform),
          data.token || null,
          data.tokenExpireTime || null,
          1, // loginType: 1 表示扩展登录
          new Date().toISOString()
        );
        if (res.code === 200) {
          console.log('[AccountManager] Token 同步成功');
          toast.success('平台登录成功');
        } else {
          console.warn('[AccountManager] Token 同步失败:', res.msg);
          toast.warning('登录成功，但同步状态失败');
        }
      } catch (error) {
        console.error('[AccountManager] Token 同步异常:', error);
        toast.warning('登录成功，但同步状态失败');
      }
    }
  });

  // 监听扩展消息 - 平台断开连接
  useExtensionListener('PLATFORM_DISCONNECTED', (data) => {
    if (data.platform) {
      console.log('[AccountManager] 收到 PLATFORM_DISCONNECTED:', data);
      updatePlatform(Number(data.platform), { 
        loginStatus: 0 
      });
    }
  });

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setOrderedPlatforms((items) => {
        const oldIndex = items.findIndex((item) => String(item.pId) === String(active.id));
        const newIndex = items.findIndex((item) => String(item.pId) === String(over.id));
        const newOrder = arrayMove(items, oldIndex, newIndex);
        saveOrder(newOrder.map(p => String(p.pId)));
        return newOrder;
      });
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const handleOpenLogin = useCallback((platform: PlatformWithStatus) => {
    // 发送消息给扩展
    sendToExtension(EXT_ACTIONS.OPEN_LOGIN_TAB, {
      platformCode: platform.platformCode,
      platformId: platform.pId,
      loginUrl: platform.platformLoginUrl,
    });
    toast.info(`正在打开 ${platform.platformName} 登录页面...`);
  }, [sendToExtension]);

  const handleLogout = useCallback((platform: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSelectedPlatform(platform);
    setConfirmAction('logout');
    setShowConfirmModal(true);
  }, []);

  const handleUnbind = useCallback((platform: PlatformWithStatus, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setSelectedPlatform(platform);
    setConfirmAction('unbind');
    setShowConfirmModal(true);
  }, []);

  const confirmLogout = async () => {
    if (!selectedPlatform) return;
    try {
      // 发送消息给扩展
      sendToExtension(EXT_ACTIONS.CLEAR_TOKEN, {
        platformCode: selectedPlatform.platformCode,
        platformId: selectedPlatform.pId,
      });
      
      // 更新本地状态
      updatePlatform(selectedPlatform.pId, { loginStatus: 0 });
      toast.success(`已退出 ${selectedPlatform.platformName} 登录`);
    } catch (error) {
      console.error('退出登录失败:', error);
      toast.error('退出登录失败，请重试');
    } finally {
      setShowConfirmModal(false);
      setSelectedPlatform(null);
      setConfirmAction(null);
    }
  };

  const confirmUnbind = async () => {
    if (!selectedPlatform) return;
    try {
      const response = await apiUnbindPlatform(selectedPlatform.pId);
      if (response.code === 200) {
        updatePlatform(selectedPlatform.pId, { bindStatus: 0, loginStatus: 0 });
        toast.success(`已解绑 ${selectedPlatform.platformName}`);
      } else {
        toast.error(response.msg || '解绑失败');
      }
    } catch (error) {
      console.error('解绑失败:', error);
      toast.error('解绑失败，请重试');
    } finally {
      setShowConfirmModal(false);
      setSelectedPlatform(null);
      setConfirmAction(null);
    }
  };

  const handleConfirm = () => {
    if (confirmAction === 'logout') {
      confirmLogout();
    } else if (confirmAction === 'unbind') {
      confirmUnbind();
    }
  };

  const handleCancel = () => {
    setShowConfirmModal(false);
    setSelectedPlatform(null);
    setConfirmAction(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (orderedPlatforms.length === 0) {
    return (
      <div className="text-center py-12">
        <FiInfo className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">暂无平台数据</h3>
        <p className="mt-1 text-sm text-gray-500">请检查网络连接或联系管理员</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={orderedPlatforms.map(p => String(p.pId))} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {orderedPlatforms.map((platform) => (
              <SortableCard
                key={platform.pId}
                platform={platform}
                onOpenLogin={handleOpenLogin}
                onLogout={handleLogout}
                onUnbind={handleUnbind}
              />
            ))}
          </div>
        </SortableContext>
        <DragOverlay>
          {activeId ? (
            <CardContent
              platform={orderedPlatforms.find(p => String(p.pId) === activeId)!}
              onOpenLogin={handleOpenLogin}
              onLogout={handleLogout}
              onUnbind={handleUnbind}
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      <SimpleConfirmModal
        open={showConfirmModal}
        title={confirmAction === 'logout' ? '确认退出登录' : '确认取消授权'}
        message={
          confirmAction === 'logout'
            ? `确定要退出 ${selectedPlatform?.platformName} 的登录吗？`
            : `确定要取消 ${selectedPlatform?.platformName} 的授权吗？取消后需要重新授权才能使用。`
        }
        confirmText={confirmAction === 'logout' ? '退出登录' : '取消授权'}
        cancelText='取消'
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
};