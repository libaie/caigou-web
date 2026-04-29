import { useState, useCallback, useEffect, useRef } from 'react';
import type { CompareResultItem, PlatformStatus, ProductCompareResult } from '../components/CompareResults';
import type { PlatformItem, UserPlatform } from '../api/types';
import { apiGetPlatformToken, apiGetUserPlatforms } from '../api';
import { useExtension, useExtensionListener } from './useExtension';

// ==========================================
// 扩展通信工具
// ==========================================

interface ExtensionMessage {
  source?: string;
  action?: string;
  taskId?: string;
  platform?: string;
  platformName?: string;
  success?: boolean;
  items?: any[];
  error?: string;
  isAppend?: boolean;
  totalPlatforms?: number;
  successCount?: number;
}

// ==========================================
// 生成唯一任务ID
// ==========================================

let taskIdCounter = 0;
const generateTaskId = () => {
  taskIdCounter++;
  return `task_${Date.now()}_${taskIdCounter}`;
};

// ==========================================
// 平台自动甄别（核心逻辑）
// ==========================================

/**
 * 自动甄别可用平台：
 * 1. 调用 /yy/platform/myList 获取已绑定平台（bindStatus=1）
 * 2. 对每个已绑定平台调用 /yy/platform/token/{id} 检查 Token 有效性
 * 3. 返回 Token 有效（isValid=true）的平台列表
 * 4. 返回 Token 失效的平台 ID 列表（供前端提醒用户重新登录）
 */
async function detectAvailablePlatforms(
  allPlatforms: PlatformItem[]
): Promise<{ valid: PlatformItem[]; expired: number[] }> {
  const valid: PlatformItem[] = [];
  const expired: number[] = [];

  try {
    // 第一步：获取用户已绑定列表
    const boundRes = await apiGetUserPlatforms();
    if (boundRes.code !== 200 || !Array.isArray(boundRes.data)) {
      console.warn('[采集] 获取绑定平台列表失败');
      return { valid, expired };
    }

    const boundPlatforms = (boundRes.data as UserPlatform[]).filter(p => p.bindStatus === 1);
    if (boundPlatforms.length === 0) {
      return { valid, expired };
    }

    // 第二步：逐一检查 Token 有效性
    for (const bp of boundPlatforms) {
      const platformConfig = allPlatforms.find(p => p.pId === bp.platformId);
      if (!platformConfig) continue;

      try {
        const tokenRes = await apiGetPlatformToken(bp.platformId);
        if (tokenRes.code === 200 && tokenRes.data?.token && tokenRes.data?.isValid) {
          valid.push(platformConfig);
        } else {
          expired.push(bp.platformId);
        }
      } catch {
        expired.push(bp.platformId);
      }
    }
  } catch (err) {
    console.error('[采集] 自动甄别平台失败:', err);
  }

  return { valid, expired };
}

// ==========================================
// 平台显示名称映射
// ==========================================

const PLATFORM_NAMES: Record<string, string> = {
  'ysbang': '药师帮',
  'yaoex': '药易购',
  'xmyc': '熊猫药药',
  'ybm100': '药帮忙',
  'yyc': '一药城',
  'mhyy': '明和药业',
};

const getPlatformName = (id: string) => PLATFORM_NAMES[id] || id;

// ==========================================
// 主 Hook
// ==========================================

export function useCompare() {
  const [results, setResults] = useState<ProductCompareResult[]>([]);
  const taskMapRef = useRef<Map<string, string>>(new Map());
  const allPlatformsRef = useRef<PlatformItem[]>([]);
  
  // 获取扩展通信函数
  const { sendToExtension } = useExtension();

  // 注册全部平台配置（由调用方从 /yy/platform/listAll 获取）
  const registerPlatforms = useCallback((platforms: PlatformItem[]) => {
    allPlatformsRef.current = platforms;
  }, []);

  // 监听扩展消息 - 单平台结果
  useExtensionListener('PLATFORM_RESULT', (data: ExtensionMessage) => {
    if (!data.taskId) return;
    
    const { taskId, platform, platformName, success, items, error, isAppend } = data;
    let targetKeyword: string | null = null;
    taskMapRef.current.forEach((tid, kw) => { if (tid === taskId) targetKeyword = kw; });
    if (!targetKeyword) return;

    setResults(prev => prev.map(result => {
      if (result.keyword !== targetKeyword) return result;
      const newItems: CompareResultItem[] = (items || []).map((item: any, idx: number) => ({
        id: `${platform}_${item.name}_${idx}`,
        platform: platformName || platform || '未知',
        platformId: platform || '',
        name: item.name || '未知',
        price: item.price || 0,
        stock: item.stock || '未知',
        spec: item.spec,
        manufacturer: item.manufacturer,
        originalData: item,
      }));
      const existingItems = isAppend
        ? result.items.filter(i => i.platformId !== platform)
        : result.items;
      return {
        ...result,
        items: [...existingItems, ...newItems],
        platformStatuses: result.platformStatuses.map(ps =>
          ps.platformId === platform
            ? { ...ps, status: success ? 'success' : 'error', itemCount: newItems.length, error }
            : ps
        ),
      };
    }));
  });

  // 监听扩展消息 - 任务完成
  useExtensionListener('TASK_COMPLETE', (data: ExtensionMessage) => {
    if (!data.taskId) return;
    
    taskMapRef.current.forEach((tid, kw) => {
      if (tid === data.taskId) {
        setResults(prev => prev.map(r => r.keyword === kw ? { ...r, loading: false } : r));
      }
    });
  });

  // 清理任务映射
  useEffect(() => {
    return () => {
      taskMapRef.current.clear();
    };
  }, []);

  /**
   * 发起比价（自动甄别可用平台）
   */
  const startCompare = useCallback(async (
    keywords: string[],
    onPlatformExpired?: (expiredPlatformIds: number[]) => void
  ) => {
    const allPlatforms = allPlatformsRef.current;
    if (allPlatforms.length === 0 || keywords.length === 0) return;

    // 自动甄别
    const { valid, expired } = await detectAvailablePlatforms(allPlatforms);

    if (expired.length > 0 && onPlatformExpired) {
      onPlatformExpired(expired);
    }
    if (valid.length === 0) return;

    // 构建传给扩展的配置
    const configs: Record<string, any> = {};
    const platformIds: string[] = [];
    for (const p of valid) {
      const pid = p.pId.toString();
      platformIds.push(pid);
      const searchApi = p.apis?.find((a: any) => a.apiType === 'search' && a.isActive === 1);
      configs[pid] = {
        id: pid,
        name: p.platformName,
        loginUrl: p.platformLoginUrl,
        homeUrl: p.platformHomeUrl || '',
        token: p.token || '',
        apiUrl: searchApi?.apiUrl || '',
        apiMethod: searchApi?.apiMethod || 'POST',
        buildBody: searchApi?.buildBody || '',
        normalize: searchApi?.normalize || '',
        usePageSign: searchApi?.usePageSign || 0,
        signScript: searchApi?.signScript || '',
        dataEncrypt: searchApi?.dataEncrypt || 0,
        entryPath: searchApi?.entryPath || '',
        encryptDataPath: searchApi?.encryptDataPath || '',
      };
    }

    // 对每个关键词发起采集
    for (const keyword of keywords) {
      const taskId = generateTaskId();
      taskMapRef.current.set(keyword, taskId);

      const platformStatuses: PlatformStatus[] = platformIds.map(pid => ({
        platformId: pid,
        platformName: configs[pid]?.name || getPlatformName(pid),
        status: 'loading' as const,
        itemCount: 0,
      }));

      setResults(prev => {
        const existing = prev.find(r => r.keyword === keyword);
        if (existing) {
          return prev.map(r => r.keyword === keyword
            ? {
                ...r, loading: true,
                platformStatuses: [
                  ...r.platformStatuses.filter(ps => !platformIds.includes(ps.platformId)),
                  ...platformStatuses,
                ],
              }
            : r
          );
        }
        return [...prev, { keyword, items: [], platformStatuses, loading: true }];
      });

      sendToExtension("BATCH_FETCH", {
        taskId,
        platforms: platformIds,
        keyword,
        configs,
      });
    }
  }, [sendToExtension]);

  /**
   * 追加采集（用户手动新增平台）
   */
  const appendCompare = useCallback(async (keyword: string, platformId: string, platformConfig?: PlatformItem) => {
    const existingTask = taskMapRef.current.get(keyword);
    const taskId = existingTask || generateTaskId();
    if (!existingTask) taskMapRef.current.set(keyword, taskId);

    setResults(prev => prev.map(result => {
      if (result.keyword !== keyword) return result;
      return {
        ...result, loading: true,
        platformStatuses: result.platformStatuses.map(ps =>
          ps.platformId === platformId ? { ...ps, status: 'loading' as const } : ps
        ),
      };
    }));

    // 检查 Token 有效性
    let tokenValid = false;
    try {
      const res = await apiGetPlatformToken(parseInt(platformId) || 0);
      tokenValid = res.code === 200 && !!res.data?.isValid;
    } catch { tokenValid = false; }

    const searchApi = platformConfig?.apis?.find((a: any) => a.apiType === 'search' && a.isActive === 1);
    sendToExtension("APPEND_FETCH", {
      taskId,
      platform: platformId,
      keyword,
      config: platformConfig ? {
        id: platformId,
        name: platformConfig.platformName,
        loginUrl: platformConfig.platformLoginUrl,
        homeUrl: platformConfig.platformHomeUrl || '',
        token: platformConfig.token || '',
        apiUrl: searchApi?.apiUrl || '',
        apiMethod: searchApi?.apiMethod || 'POST',
        buildBody: searchApi?.buildBody || '',
        normalize: searchApi?.normalize || '',
        usePageSign: searchApi?.usePageSign || 0,
        signScript: searchApi?.signScript || '',
        dataEncrypt: searchApi?.dataEncrypt || 0,
        entryPath: searchApi?.entryPath || '',
        encryptDataPath: searchApi?.encryptDataPath || '',
      } : undefined,
      tokenExpired: !tokenValid,
    });
  }, [sendToExtension]);

  const removeResult = useCallback((keyword: string) => {
    setResults(prev => prev.filter(r => r.keyword !== keyword));
    taskMapRef.current.delete(keyword);
  }, []);

  const clearAll = useCallback(() => {
    setResults([]);
    taskMapRef.current.clear();
  }, []);

  return {
    results,
    registerPlatforms,
    startCompare,
    appendCompare,
    removeResult,
    clearAll,
  };
}
