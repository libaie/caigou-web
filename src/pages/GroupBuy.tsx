import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import { FiZap, FiUpload, FiPlus, FiTrash2, FiBarChart2, FiX, FiSettings } from 'react-icons/fi';
import { lazy, Suspense } from 'react';
const ExcelImportModal = lazy(() => import('../components/ExcelImportModal'));
const AddProductModal = lazy(() => import('../components/AddProductModal'));
const CompareResults = lazy(() => import('../components/CompareResults'));
import type { UploadedFile, CompareItem } from '../components/ExcelImportModal';
import { useCompare } from '../hooks/useCompare';
import { usePlatform } from '../context/PlatformContext';
import { toast } from '../components/Toast';

const TABLE_HEADERS = ['品名', '规格', '厂家', '条形码', '购买数', '最近采购价', '操作'];

// 平台运行时状态
interface PlatformWithStatus {
  pId: number;
  id: string;
  platformName: string;
  platformLoginUrl: string;
  platformHomeUrl?: string;
  platformApiUrl?: string;
  platformBuildBody?: string;
  platformNormalize?: string;
  homeUrl?: string;
  apiUrl?: string;
  buildBody?: string;
  normalize?: string;
  status: '已绑定' | '未绑定';
  enabled: boolean;
  loginState: 'offline' | 'logging' | 'online';
}

const GroupBuy = () => {
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [compareList, setCompareList] = useState<CompareItem[]>([]);
  const [showPlatformSelector, setShowPlatformSelector] = useState(false);

  const { results, registerPlatforms, startCompare, appendCompare, removeResult, clearAll: clearResults } = useCompare();
  
  // 平台状态
  const { platforms: apiPlatforms } = usePlatform();
  const [platforms, setPlatforms] = useState<PlatformWithStatus[]>([]);

  // API 数据转换 + 注册平台配置
  useEffect(() => {
    setPlatforms(prev => apiPlatforms.map(api => {
      const existing = prev.find(p => p.pId === api.pId);
      return {
        ...api,
        id: api.pId.toString(),
        status: existing?.status || '未绑定',
        enabled: existing?.enabled || false,
        loginState: existing?.loginState || 'offline'
      };
    }));
    registerPlatforms(apiPlatforms);
  }, [apiPlatforms, registerPlatforms]);

  // 监听扩展消息
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (data.source !== 'EXTENSION_BACKGROUND') return;
      if (data.action === 'PLATFORM_READY' && data.platform) {
        setPlatforms(prev => prev.map(p => p.id === data.platform ? { ...p, loginState: 'online', enabled: true, status: '已绑定' } : p));
      }
      if (data.action === 'PLATFORM_DISCONNECTED' && data.platform) {
        setPlatforms(prev => prev.map(p => p.id === data.platform ? { ...p, loginState: 'offline', enabled: false } : p));
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // 读取 URL 的 q 参数，自动触发搜索
  useEffect(() => {
    const q = searchParams.get('q');
    const taskId = searchParams.get('taskId');
    
    if (q) {
      setSearchQuery(q);
      
      // 如果没有taskId，说明是从其他地方跳转，需要手动触发搜索
      // 如果有taskId，说明从Home.tsx跳转，已经触发了扩展采集
      if (!taskId) {
        setAddProductOpen(true);
      }
    }
  }, [searchParams]);

  const handleImportConfirm = (files: UploadedFile[]) => {
    const allItems = files.flatMap(f => f.data);
    setCompareList(prev => {
      const existingIds = new Set(prev.map(i => i.id));
      const newItems = allItems.filter(i => !existingIds.has(i.id));
      return [...prev, ...newItems].slice(0, 50);
    });
    setImportOpen(false);
  };

  const handleAddProduct = (item: CompareItem) => {
    setCompareList(prev => {
      if (prev.some(c => c.id === item.id)) return prev;
      const next = [...prev, item];
      return next.slice(0, 50);
    });
  };

  const removeFromCompare = (id: string) => {
    setCompareList(prev => prev.filter(i => i.id !== id));
  };

  const clearList = () => {
    setCompareList([]);
  };

  // ==========================================
  // 核心：开始比价（自动甄别可用平台）
  // ==========================================
  const handleStartCompare = useCallback(async () => {
    if (compareList.length === 0) {
      toast.warning('请先添加要比价的商品');
      return;
    }

    const keywords = compareList.map(item => item.name);
    toast.info(`开始采集 ${keywords.length} 个商品，自动甄别可用平台...`);

    // 调用采集（自动甄别，无需手动传平台列表）
    await startCompare(keywords, (expiredIds) => {
      const expiredNames = expiredIds
        .map(id => platforms.find(p => p.id === id?.toString())?.platformName || id)
        .filter(Boolean);
      if (expiredNames.length > 0) {
        toast.warning(`${expiredNames.join('、')} Token已失效，请先重新登录`);
      }
    });
  }, [compareList, platforms, startCompare]);

  // 追加采集（新增平台）
  const handleAppendPlatform = useCallback(async (platformId: string) => {
    if (compareList.length === 0) return;
    const platformConfig = platforms.find(p => p.id === platformId);
    const keywords = compareList.map(item => item.name);
    for (const keyword of keywords) {
      await appendCompare(keyword, platformId, platformConfig as any);
    }
    toast.success(`已追加平台采集任务`);
  }, [compareList, platforms, appendCompare]);

  // 清空所有
  const handleClearAll = () => {
    clearList();
    clearResults();
  };

  return (
    <div className="w-full relative z-10 pb-20">
      {/* 标题栏 */}
      <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100 flex items-center gap-3">
            <div className="w-1 h-5 sm:w-1.5 sm:h-6 bg-cyan-400 rounded-full shadow-[0_0_10px_rgba(0,240,255,0.8)]"></div>
            批量比价
            <motion.div 
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="flex items-center text-emerald-400 text-[10px] sm:text-xs font-medium bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30"
            >
              <FiZap className="mr-1" /> 系统已实时监控价格
            </motion.div>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 ml-3 sm:ml-4">添加商品快速比价，享受更低批发采购价</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-cyan-400 bg-cyan-500/10 px-3 py-1.5 sm:py-2 rounded-lg border border-cyan-500/20 hover:bg-cyan-500/20 hover:border-cyan-500/40 transition-all"
          >
            <FiUpload size={14} /> 上传表格
          </button>
          <button
            onClick={() => setAddProductOpen(true)}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-400 bg-emerald-500/10 px-3 py-1.5 sm:py-2 rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20 hover:border-emerald-500/40 transition-all"
          >
            <FiPlus size={14} /> 添加商品
          </button>
          <button
            onClick={handleClearAll}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-red-400 bg-red-500/10 px-3 py-1.5 sm:py-2 rounded-lg border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/40 transition-all"
          >
            <FiTrash2 size={14} /> 清空列表
          </button>
          <button
            onClick={handleStartCompare}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-amber-400 bg-amber-500/10 px-3 py-1.5 sm:py-2 rounded-lg border border-amber-500/20 hover:bg-amber-500/20 hover:border-amber-500/40 transition-all"
          >
            <FiBarChart2 size={14} /> 开始比价
          </button>
        </div>
      </div>

      {/* 待比价商品列表 */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel p-5 sm:p-6 relative overflow-hidden mb-6"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="relative z-10">
          {/* 标题 */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-cyan-500/10 flex items-center justify-center">
                <FiBarChart2 className="text-cyan-400" size={14} />
              </div>
              <h3 className="text-sm font-semibold text-slate-200">待比价商品列表</h3>
              <span className="flex items-center gap-1.5 text-[11px] text-slate-500 ml-2 px-2 py-0.5 rounded-md bg-white/5 border border-white/10">
                <span>共</span>
                <span className="text-cyan-400 font-semibold font-mono">{compareList.length}</span>
                <span>条数据</span>
                <span className="text-slate-600 mx-0.5">·</span>
                <span>最多</span>
                <span className="text-slate-300 font-mono">50</span>
                <span>条</span>
              </span>
            </div>
            {/* 平台选择器 */}
            <div className="relative">
              <button
                onClick={() => setShowPlatformSelector(!showPlatformSelector)}
                className="flex items-center gap-1.5 text-xs text-slate-400 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/10 transition-all"
              >
                <FiSettings size={12} />
                采集平台 ({platforms.filter(p => p.enabled && p.loginState === 'online').length})
              </button>

              {showPlatformSelector && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-white/10 rounded-xl shadow-xl z-50 p-2">
                  <p className="text-[10px] text-slate-500 px-2 py-1">已连接的平台：</p>
                  {platforms.filter(p => p.status === '已绑定').map(platform => {
                    const isEnabled = platform.enabled && platform.loginState === 'online';
                    return (
                      <button
                        key={platform.id}
                        onClick={() => {
                          if (isEnabled) {
                            handleAppendPlatform(platform.id);
                          }
                        }}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all ${
                          isEnabled 
                            ? 'text-slate-200 hover:bg-white/10' 
                            : 'text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${isEnabled ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                        {platform.platformName}
                        {isEnabled && <span className="ml-auto text-[10px] text-emerald-400">已连接</span>}
                      </button>
                    );
                  })}
                  {platforms.filter(p => p.status === '已绑定' && p.enabled && p.loginState === 'online').length === 0 && (
                    <p className="text-xs text-slate-500 px-2 py-2">暂无已连接平台</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 表头 */}
          <div className="grid grid-cols-[2fr_1.2fr_1.5fr_1.5fr_0.8fr_1fr_60px] gap-1 px-4 py-2.5 bg-white/5 text-[11px] text-slate-500 font-medium rounded-t-xl border border-white/10 border-b-0">
            {TABLE_HEADERS.map(h => (
              <span key={h} className={h === '购买数' || h === '操作' ? 'text-center' : h === '最近采购价' ? 'text-right' : ''}>
                {h}
              </span>
            ))}
          </div>
          
          {/* 表体 */}
          {compareList.length === 0 ? (
            <div className="py-20 text-center rounded-b-xl border border-white/10 border-t-0">
              <p className="text-sm text-slate-500 mb-1">暂无待比价商品</p>
              <p className="text-xs text-slate-600">点击「添加商品」或「上传表格」开始比价</p>
            </div>
          ) : (
            <div className="rounded-b-xl border border-white/10 border-t-0 overflow-hidden">
              <div className="max-h-[300px] overflow-y-auto">
                <AnimatePresence>
                  {compareList.map((item, i) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`grid grid-cols-[2fr_1.2fr_1.5fr_1.5fr_0.8fr_1fr_60px] gap-1 px-4 py-3 items-center border-t border-white/5 hover:bg-white/[0.02] transition-colors ${i % 2 === 0 ? '' : 'bg-white/[0.01]'}`}
                    >
                      <span className="text-xs text-slate-200 font-medium truncate">{item.name}</span>
                      <span className="text-xs text-slate-400 truncate">{item.spec}</span>
                      <span className="text-xs text-slate-400 truncate">{item.manufacturer}</span>
                      <span className="text-[11px] text-slate-500 font-mono truncate">{item.barcode || '—'}</span>
                      <span className="text-xs text-slate-400 text-center">{item.purchaseCount ?? '—'}</span>
                      <span className="text-xs text-emerald-400 text-right font-mono">¥{item.price.toFixed(2)}</span>
                      <div className="flex justify-center">
                        <button
                          onClick={() => removeFromCompare(item.id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          title="移除"
                        >
                          <FiX size={14} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* 比价结果展示 */}
      {results.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
            <FiBarChart2 className="text-cyan-400" />
            比价结果
          </h3>
          <Suspense fallback={<div className="text-slate-500 text-sm">加载中...</div>}>
            <CompareResults results={results} onRemoveProduct={removeResult} />
          </Suspense>
        </div>
      )}

      {/* 弹窗 */}
      <Suspense fallback={null}>
        <ExcelImportModal
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onConfirm={handleImportConfirm}
        />
      </Suspense>
      <Suspense fallback={null}>
        <AddProductModal
          open={addProductOpen}
          onClose={() => { setAddProductOpen(false); setSearchQuery(''); }}
          onAdd={handleAddProduct}
          onRemove={removeFromCompare}
          addedIds={compareList.map(i => i.id)}
          initialQuery={searchQuery}
        />
      </Suspense>
    </div>
  );
};

export default GroupBuy;
