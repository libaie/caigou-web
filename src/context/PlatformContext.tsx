import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiGetPlatformAccounts} from '../api';
import type { PlatformItem } from '../api/types';
import { useAuth } from '../hooks/useAuth';

/**
 * 平台平台 + 用户绑定状态（后端定时维护 loginStatus）
 *
 * loginStatus 含义（后端定时校验）：
 *   1 = 已绑定 + Token 有效（后端定时校验通过）
 *   0 = 未绑定 / 已绑定但 Token 失效（需要用户去登录）
 */
export interface PlatformWithStatus extends PlatformItem {
  bindStatus: number;      // 0未绑定 1已绑定
  loginStatus: number;     // 0需登录 1有效（后端定时校验结果）
  platformUsername?: string;
  platformNickname?: string;
  bindTime?: string;
  lastLoginTime?: string;
  lastSyncTime?: string;
}

interface PlatformContextType {
  platforms: PlatformWithStatus[];
  loading: boolean;
  refreshPlatforms: () => void;
  updatePlatform: (platformId: number, updates: Partial<PlatformWithStatus>) => void;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [platforms, setPlatforms] = useState<PlatformWithStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const { isAuthenticated } = useAuth();
  const hasFetchedRef = useRef(false);
  const fetchPlatformsPromiseRef = useRef<Promise<void> | null>(null);

  const fetchPlatforms = useCallback(async () => {
    if (fetchPlatformsPromiseRef.current) {
      return fetchPlatformsPromiseRef.current;
    }

    const promise = (async () => {
      setLoading(true);
      try {
        // 后端 listAll 已合并用户绑定状态 + loginStatus（定时任务维护）
        const res = await apiGetPlatformAccounts();
        if (res.code === 200 && Array.isArray(res.data)) {
          setPlatforms(res.data.map((p: any) => ({
            pId: p.pId,
            platformName: p.platformName,
            platformCode: p.platformCode,
            platformLogoUrl: p.platformLogoUrl,
            platformLoginUrl: p.platformLoginUrl,
            platformHomeUrl: p.platformHomeUrl,
            tokenDomain: p.tokenDomain,
            tokenKey: p.tokenKey,
            token: p.token,
            tokenStorageType: p.tokenStorageType,
            apis: p.apis || [],
            // 用户绑定状态
            bindStatus: p.bindStatus ?? 0,
            loginStatus: p.loginStatus ?? 0,
            platformUsername: p.platformUsername,
            platformNickname: p.platformNickname,
            bindTime: p.bindTime,
            lastLoginTime: p.lastLoginTime,
            lastSyncTime: p.lastSyncTime,
          })));
        }
      } catch (e) {
        console.error('[平台Context] 获取平台数据失败:', e);
      } finally {
        setLoading(false);
        fetchPlatformsPromiseRef.current = null;
      }
    })();

    fetchPlatformsPromiseRef.current = promise;
    return promise;
  }, []);

  // 前端直接更新单个平台状态（无需请求后端）
  const updatePlatform = useCallback((platformId: number, updates: Partial<PlatformWithStatus>) => {
    setPlatforms(prev => prev.map(p => 
      p.pId === platformId ? { ...p, ...updates } : p
    ));
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      if (hasFetchedRef.current) return;
      hasFetchedRef.current = true;
      fetchPlatforms();
    } else {
      hasFetchedRef.current = false;
      setLoading(false);
      setPlatforms([]);
    }
  }, [isAuthenticated, fetchPlatforms]);

  return (
    <PlatformContext.Provider value={{ 
      platforms, 
      loading, 
      refreshPlatforms: fetchPlatforms,
      updatePlatform
    }}>
      {children}
    </PlatformContext.Provider>
  );
};

export const usePlatform = () => {
  const context = useContext(PlatformContext);
  if (context === undefined) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return context;
};
