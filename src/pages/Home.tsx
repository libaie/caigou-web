/**
 * 首页 - 商品搜索与展示
 * 
 * v2.5 更新：
 * 1. 商品卡进一步美化
 * 2. 精致阴影、边框、标签
 * 3. 更好的视觉层次
 */

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { 
  FiSearch, FiShoppingBag, FiRefreshCw, 
  FiHeart, FiX, FiTruck, FiShield,
  FiChevronUp, FiPercent, FiClock, FiTrash2
} from 'react-icons/fi';
import { usePlatform } from '../context/PlatformContext';
import { useExtension, useExtensionListener } from '../hooks/useExtension';
import { apiDecryptData } from '../api';
import { toast } from '../components/Toast';

type SortType = 'price_asc' | 'price_desc' | 'stock_desc' | 'sales_desc';

export interface StandardProduct {
  id: string | number;
  productId?: string;
  skuId?: string;
  sourcePlatform: string;
  sourceApi?: string;       // 数据来源: hot/search/flash_kill
  platformName?: string;
  barcode?: string;
  productName?: string;
  commonName?: string;
  brandName?: string;
  manufacturer?: string;
  approvalNumber?: string;
  categoryId?: string;
  categoryName?: string;
  specification?: string;
  unit?: string;
  packingRatio?: string;
  minOrderQty?: number;
  maxOrderQty?: number;
  productStatus?: string;
  stockQuantity?: number;
  salesVolume?: number;
  mainImages?: string;
  productionDate?: string;
  expirationDate?: string;
  shelfLife?: string;
  isPrescriptionDrug?: number;
  medicareType?: string;
  traceabilityCodeStatus?: number;
  priceRetail?: number;
  priceCurrent?: number;
  priceAssemble?: number;
  isTaxIncluded?: number;
  freightAmount?: number;
  freeShippingThreshold?: number;
  shopName?: string;
  // 标签与活动
  tags?: string[];
  marketingTags?: string[];
  activityDetails?: any[];
  purchaseLimits?: {
    minOrderQty?: number;
    maxOrderQty?: number;
    limitType?: string;
    limitDesc?: string;
  };
  collectedAt?: string;
  syncedAt?: string;
}

const PAGE_SIZE = 30;
const SEARCH_HISTORY_KEY = 'search_history';
const MAX_HISTORY = 10;

// 解析 JSON 数组字段
const parseJsonArray = (val: any): string[] => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch { return []; }
  }
  return [];
};

// 解析 JSON 对象字段
const parseJsonObject = (val: any): any => {
  if (!val) return {};
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch { return {}; }
  }
  return {};
};

// 将原始数据转换为 StandardProduct
const transformToStandardProduct = (
  p: any,
  platformCode: string,
  platformName: string
): StandardProduct => {
  return {
    id: p.skuId || p.productId || p.id || Math.random().toString(),
    productId: p.productId,
    skuId: p.skuId,
    sourcePlatform: platformCode,
    sourceApi: p.sourceApi || p.source_api,
    platformName: platformName,
    barcode: p.barcode,
    productName: p.productName,
    commonName: p.commonName || p.genericName || p.drugName || '未知药品',
    brandName: p.brandName || p.brand,
    manufacturer: p.manufacturer || p.factory || '未知厂家',
    approvalNumber: p.approvalNumber,
    categoryName: p.categoryName,
    specification: p.specification || p.spec || '暂无规格',
    unit: p.unit,
    packingRatio: p.packingRatio,
    minOrderQty: p.minOrderQty || p.min_order_qty || 1,
    maxOrderQty: p.maxOrderQty || p.max_order_qty,
    productStatus: p.productStatus || (p.stockQuantity > 0 ? '有货' : '缺货'),
    stockQuantity: p.stockQuantity ?? p.stock ?? 0,
    salesVolume: p.salesVolume || p.sales,
    mainImages: p.mainImages || p.main_images || p.image || p.productImage || p.drugImage || p.img || p.imageUrl || '',
    expirationDate: p.expirationDate || p.validUntil || p.validDate,
    productionDate: p.productionDate,
    shelfLife: p.shelfLife,
    isPrescriptionDrug: p.isPrescriptionDrug,
    medicareType: p.medicareType,
    traceabilityCodeStatus: p.traceabilityCodeStatus,
    priceRetail: p.priceRetail || p.retail_price,
    priceCurrent: p.priceCurrent || p.currentPrice || p.price || 0,
    priceAssemble: p.priceAssemble || p.price_assemble,
    isTaxIncluded: p.isTaxIncluded,
    freightAmount: p.freightAmount,
    freeShippingThreshold: p.freeShippingThreshold,
    shopName: p.shopName || p.supplier || p.provider_name || '未知供应商',
    // 标签与活动字段
    tags: parseJsonArray(p.tags),
    marketingTags: parseJsonArray(p.marketingTags || p.marketing_tags),
    activityDetails: parseJsonArray(p.activityDetails || p.activity_details),
    purchaseLimits: parseJsonObject(p.purchaseLimits || p.purchase_limits),
    collectedAt: p.collectedAt,
    syncedAt: p.syncedAt
  } as StandardProduct;
};

// 从响应数据中提取产品列表并转换
const extractAndTransformProducts = (
  data: any,
  platformCode: string,
  platformName: string
): StandardProduct[] => {
  const realJson = typeof data === 'string' ? JSON.parse(data) : data;
  const products = realJson.products || realJson.data?.products || realJson.data?.wholesales || realJson.data?.list || realJson.list || realJson.rows || [];
  return products.map((p: any) => transformToStandardProduct(p, platformCode, platformName));
};

const Home = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { platforms } = usePlatform();
  const { sendToExtension } = useExtension();
  const [productList, setProductList] = useState<StandardProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [sortBy, setSortBy] = useState<SortType>('price_asc');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SEARCH_HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [showHistory, setShowHistory] = useState(false);
  const historyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const sortedProductList = useMemo(() => {
    const sorted = [...productList];
    switch (sortBy) {
      case 'price_asc': return sorted.sort((a, b) => (a.priceCurrent || 0) - (b.priceCurrent || 0));
      case 'price_desc': return sorted.sort((a, b) => (b.priceCurrent || 0) - (a.priceCurrent || 0));
      case 'stock_desc': return sorted.sort((a, b) => (b.stockQuantity || 0) - (a.stockQuantity || 0));
      case 'sales_desc': return sorted.sort((a, b) => (b.salesVolume || 0) - (a.salesVolume || 0));
      default: return sorted;
    }
  }, [productList, sortBy]);

  const displayedList = useMemo(() => {
    return sortedProductList.slice(0, displayCount);
  }, [sortedProductList, displayCount]);

  const hasMore = displayCount < sortedProductList.length;

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setTimeout(() => {
      setDisplayCount(prev => Math.min(prev + PAGE_SIZE, sortedProductList.length));
      setLoadingMore(false);
    }, 300);
  }, [loadingMore, hasMore, sortedProductList.length]);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) loadMore();
      },
      { threshold: 0.1, rootMargin: '100px' }
    );
    if (loadMoreRef.current) observerRef.current.observe(loadMoreRef.current);
    return () => { if (observerRef.current) observerRef.current.disconnect(); };
  }, [hasMore, loadingMore, loadMore]);

  useEffect(() => {
    const handleScroll = () => setShowBackTop(window.scrollY > 600);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 页面加载时获取推荐商品（带缓存，通过插件采集）
  useEffect(() => {
    const CACHE_KEY = 'home_recommend_products';
    
    // 检查缓存（站内跳转使用缓存，页面刷新才重新采集）
    const cachedData = sessionStorage.getItem(CACHE_KEY);
    const isPageRefresh = !sessionStorage.getItem('home_session_active');
    
    if (cachedData && !isPageRefresh) {
      try {
        const products = JSON.parse(cachedData) as StandardProduct[];
        setProductList(products);
        console.log('[Home] 使用缓存推荐商品:', products.length, '件');
        return;
      } catch (err) {
        console.error('[Home] 缓存解析失败:', err);
      }
    }
    
    // 页面刷新或无缓存，发送采集信号给插件
    const activePlatforms = platforms.filter(p => p.bindStatus === 1 && p.loginStatus === 1);
    if (activePlatforms.length > 0) {
      console.log('[Home] 触发推荐商品采集...');
      // setSearching(true);
      setLoading(true);
      
      const taskId = `hot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sendToExtension("BATCH_FETCH", { 
        apiCode: "hot", 
        taskId, 
        platforms: activePlatforms, 
        taskData: null 
      });
      sessionStorage.setItem('home_session_active', 'true');
    }
  }, [platforms]);

  useExtensionListener("PLATFORM_RESULT", async (resultMsg) => {
    const platformCode = resultMsg.platformCode;
    const platformName = resultMsg.platformName || platformCode;
    const apiCode = resultMsg.apiCode || "search";

    // 平台采集失败，直接提示
    if (!resultMsg.success) {
      const errorMsg = resultMsg.error || '未知错误';
      console.error(`[Home] ❌ ${platformName} 采集失败:`, errorMsg);
      toast.error(`${platformName} 采集失败: ${errorMsg}`, 5000);
      return;
    }

    // 平台返回空数据
    if (!resultMsg.data || resultMsg.data.length === 0) {
      console.warn(`[Home] ⚠️ ${platformName} 返回空数据`);
      toast.warning(`${platformName} 未找到相关商品`, 3000);
      return;
    }

    const dataEncryptType = resultMsg.dataEncrypt || 0;

    const decryptPromises = resultMsg.data.map(async (item: any) => {
      const responseData = item.response;
      if (!responseData) return null;
      
      try {
        const res = await apiDecryptData({
          platformCode,
          apiCode,
          responseData: JSON.stringify(responseData),
          dataEncryptType, 
          dataSource: 0
        });
        
        if (res.code === 200 && res.data) {
          return extractAndTransformProducts(res.data, platformCode, platformName);
        }
      } catch (err) { console.error('解密失败:', err); }
      return null;
    });
    
    const results = await Promise.all(decryptPromises);
    const newProducts = results.flat().filter(Boolean) as StandardProduct[];
    setProductList(prev => {
      const taggedProducts = apiCode === 'hot' 
        ? newProducts.map(p => ({
            ...p,
            marketingTags: [...(p.marketingTags || []), '畅销']
          }))
        : newProducts;
      
      const updated = [...prev, ...taggedProducts];
      
      if (apiCode === 'hot') {
        const CACHE_KEY = 'home_recommend_products';
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        console.log('[Home] 推荐商品已缓存:', updated.length, '件');
      }
      
      return updated;
    });
    setLoading(false);
    setSearching(false);
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    
    const activePlatforms = platforms.filter(p => p.bindStatus === 1 && p.loginStatus === 1);
    if (activePlatforms.length === 0) {
      alert('请先绑定并登录至少一个采购平台');
      navigate('/profile?tab=account');
      return;
    }

    addToHistory(q);
    setSearching(true);
    setLoading(true);
    setProductList([]);
    setDisplayCount(PAGE_SIZE);

    const taskId = `search_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const taskData = q.split(/\s+|,|，/);
    sendToExtension("BATCH_FETCH", { apiCode: "search", taskId, platforms: activePlatforms, taskData });
  };

  const parseMainImage = (mainImages?: string): string => {
    if (!mainImages) return '';
    try {
      const parsed = JSON.parse(mainImages);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : mainImages;
    } catch { return mainImages; }
  };

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const getDiscount = (current?: number, retail?: number): number | null => {
    if (!current || !retail || retail <= current) return null;
    return Math.round((1 - current / retail) * 100);
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  // 搜索历史管理
  const addToHistory = useCallback((keyword: string) => {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    setSearchHistory(prev => {
      const filtered = prev.filter(item => item !== trimmed);
      const updated = [trimmed, ...filtered].slice(0, MAX_HISTORY);
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeFromHistory = useCallback((keyword: string) => {
    setSearchHistory(prev => {
      const updated = prev.filter(item => item !== keyword);
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setSearchHistory([]);
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  }, []);

  const handleHistoryClick = useCallback((keyword: string) => {
    setSearchQuery(keyword);
    setShowHistory(false);
    // 触发搜索
    const activePlatforms = platforms.filter(p => p.bindStatus === 1 && p.loginStatus === 1);
    if (activePlatforms.length === 0) {
      alert('请先绑定并登录至少一个采购平台');
      navigate('/profile?tab=account');
      return;
    }
    addToHistory(keyword);
    setSearching(true);
    setLoading(true);
    setProductList([]);
    setDisplayCount(PAGE_SIZE);
    const taskId = `search_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const taskData = keyword.split(/\s+|,|，/);
    sendToExtension("BATCH_FETCH", { apiCode: "search", taskId, platforms: activePlatforms, taskData });
  }, [platforms, navigate, sendToExtension, addToHistory]);

  const handleInputFocus = useCallback(() => {
    if (historyTimeoutRef.current) {
      clearTimeout(historyTimeoutRef.current);
      historyTimeoutRef.current = null;
    }
    setShowHistory(true);
  }, []);

  const handleInputBlur = useCallback(() => {
    // 延迟关闭，允许点击历史项
    historyTimeoutRef.current = setTimeout(() => setShowHistory(false), 200);
  }, []);

  return (
    <div className="w-full min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* 搜索控制台 */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-gray-100/80 shadow-sm"
      >
        <div className="max-w-7xl mx-auto px-4 py-3">
          <form onSubmit={handleSearch} className="w-full max-w-2xl mx-auto">
            <div className="relative flex items-center bg-gray-50/80 rounded-2xl border border-gray-200/60 focus-within:border-blue-400/60 focus-within:bg-white focus-within:shadow-lg focus-within:shadow-blue-500/10 transition-all duration-300">
              <div className="pl-5 pr-3">
                <FiSearch className="text-gray-400" size={20} />
              </div>
              <input 
                type="text" 
                placeholder="搜索药品名称、厂家..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
                className="flex-1 h-12 bg-transparent text-gray-700 placeholder-gray-400 focus:outline-none text-[15px]"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="p-2 mr-1 text-gray-300 hover:text-gray-500 transition-colors">
                  <FiX size={18} />
                </button>
              )}
              <button 
                type="submit" 
                disabled={searching}
                className={`h-10 px-6 mr-2 rounded-xl font-medium text-sm transition-all duration-300 flex items-center gap-2 ${
                  searching 
                    ? 'bg-gray-100 text-gray-400' 
                    : 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white hover:from-blue-600 hover:to-indigo-600 shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.97]'
                }`}
              >
                {searching ? <><FiRefreshCw className="animate-spin" size={16} />搜索中</> : <><FiSearch size={16} />搜索</>}
              </button>
            </div>
          </form>
          
          {/* 搜索历史下拉面板 */}
          <AnimatePresence>
            {showHistory && searchHistory.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="w-full max-w-2xl mx-auto mt-2 bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-100/80 overflow-hidden"
              >
                <div className="px-4 py-2.5 flex items-center justify-between border-b border-gray-100/80">
                  <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
                    <FiClock size={14} className="text-gray-400" />
                    搜索历史
                  </div>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={clearHistory}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
                  >
                    <FiTrash2 size={12} />
                    清空
                  </button>
                </div>
                <div className="py-1.5 max-h-64 overflow-y-auto">
                  {searchHistory.map((keyword) => (
                    <div
                      key={keyword}
                      className="group flex items-center justify-between px-4 py-2.5 hover:bg-blue-50/60 transition-colors cursor-pointer"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleHistoryClick(keyword)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FiSearch size={13} className="text-gray-300 shrink-0" />
                        <span className="text-sm text-gray-700 truncate">{keyword}</span>
                      </div>
                      <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => { e.stopPropagation(); removeFromHistory(keyword); }}
                        className="shrink-0 p-1 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <FiX size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="flex justify-center gap-2 mt-3">
            {['感冒灵', '布洛芬', '阿莫西林', '板蓝根'].map((tag, i) => (
              <motion.button 
                key={i}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSearchQuery(tag)}
                className="px-4 py-1.5 text-sm text-gray-500 bg-gray-100/80 rounded-full hover:bg-blue-50 hover:text-blue-600 transition-all duration-200"
              >
                {tag}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 py-5">
        {/* 标题栏 */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-indigo-500 rounded-full"></div>
            <h2 className="text-xl font-bold text-gray-800">
              {productList.length > 0 ? '搜索结果' : '智能推荐'}
            </h2>
            {productList.length > 0 && (
              <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                共 {productList.length} 件 · 已显示 {displayedList.length}
              </span>
            )}
          </div>
          
          {productList.length > 0 && (
            <div className="flex items-center gap-3">
              <select 
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value as SortType); setDisplayCount(PAGE_SIZE); }}
                className="text-sm border border-gray-200 rounded-xl px-4 py-2 bg-white shadow-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-all"
              >
                <option value="price_asc">💰 价格升序</option>
                <option value="price_desc">💰 价格降序</option>
                <option value="stock_desc">📦 库存最多</option>
                <option value="sales_desc">🔥 销量最高</option>
              </select>
              
              <button 
                onClick={() => { setProductList([]); setDisplayCount(PAGE_SIZE); }}
                className="text-sm text-gray-500 hover:text-red-500 bg-white border border-gray-200 px-4 py-2 rounded-xl shadow-sm hover:border-red-200 hover:bg-red-50 transition-all"
              >
                清空
              </button>
            </div>
          )}
        </div>

        {/* 商品网格 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          <AnimatePresence>
            {displayedList.map((product, index) => {
              const mainImage = parseMainImage(product.mainImages);
              const isFavorite = favorites.has(String(product.id));
              const discount = getDiscount(product.priceCurrent, product.priceRetail);
              const hasStock = product.productStatus === '有货' || (product.stockQuantity && product.stockQuantity > 0);
              
              return (
                <motion.div 
                  key={`${product.sourcePlatform}-${product.id}`}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.6), duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="group relative bg-white rounded-2xl overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.12)] transition-all duration-500 border border-gray-100/80 hover:border-blue-100"
                >
                  {/* 图片区域 */}
                  <div className="relative h-36 bg-gradient-to-br from-gray-50 via-white to-slate-50 overflow-hidden">
                    {mainImage ? (
                      <img 
                        src={mainImage} 
                        alt={product.productName || product.commonName}
                        className="w-full h-full object-contain p-4 transition-all duration-700 group-hover:scale-110 group-hover:rotate-1" 
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <FiShoppingBag className="text-gray-200 w-12 h-12" />
                      </div>
                    )}
                    
                    {/* 悬停遮罩 */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    {/* 折扣角标 */}
                    {discount && (
                      <div className="absolute top-0 left-0">
                        <div className="bg-gradient-to-br from-red-500 to-orange-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-br-xl shadow-lg shadow-red-500/30 flex items-center gap-1">
                          <FiPercent size={10} />
                          {discount}
                        </div>
                      </div>
                    )}
                    
                    {/* 平台标签 */}
                    <div className="absolute top-2.5 right-2.5">
                      <span className="px-2.5 py-1 text-[10px] font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg shadow-md shadow-blue-500/25 backdrop-blur-sm">
                        {product.platformName || product.sourcePlatform}
                      </span>
                    </div>
                    
                    {/* 收藏按钮 */}
                    <motion.button
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(String(product.id)); }}
                      className={`absolute top-2.5 left-2.5 p-2 rounded-xl backdrop-blur-md transition-all duration-300 shadow-md ${
                        isFavorite 
                          ? 'bg-red-500 text-white shadow-red-500/30' 
                          : 'bg-white/90 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <FiHeart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
                    </motion.button>
                  </div>
                  
                  {/* 信息区域 - flex-col + 固定高度保证底部对齐 */}
                  <div className="p-3.5 flex flex-col" style={{ minHeight: '180px' }}>
                    {/* 商品名称 + 规格 */}
                    <h3 className="text-[13px] font-bold text-gray-800 line-clamp-2 group-hover:text-blue-600 transition-colors leading-snug min-h-[40px]">
                      {product.productName || product.commonName}
                      {product.specification && !(product.productName || '').includes(product.specification) && (
                        <span> {product.specification}</span>
                      )}
                    </h3>
                    
                    {/* 标签区域 - 固定高度 */}
                    <div className="flex flex-wrap gap-1 mt-2 min-h-[24px]">
                      {/* 库存状态 */}
                      <span className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                        hasStock 
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                          : 'bg-gray-50 text-gray-400 border border-gray-200'
                      }`}>
                        {hasStock ? '有货' : '缺货'}
                      </span>
                      
                      {/* 医保 */}
                      {product.medicareType && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded">
                          医保
                        </span>
                      )}
                      
                      {/* 处方药 */}
                      {product.isPrescriptionDrug === 1 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded">
                          Rx
                        </span>
                      )}
                      
                      {/* 追溯 */}
                      {product.traceabilityCodeStatus === 1 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 bg-indigo-50 border border-indigo-200 rounded">
                          <FiShield size={9} className="inline mr-0.5" />追溯
                        </span>
                      )}
                      
                      {/* 平台营销标签 - 使用平台原色 */}
                      {parseJsonArray(product.marketingTags).map((tag: any, idx: number) => {
                        const label = tag.text || tag.word || tag.name || '';
                        if (!label) return null;
                        return (
                          <span
                            key={idx}
                            className="px-1.5 py-0.5 text-[10px] font-semibold rounded"
                            style={{
                              color: tag.textColor || '#666',
                              backgroundColor: tag.bgColor || '#f5f5f5',
                              border: `1px solid ${tag.borderColor || '#ddd'}`
                            }}
                          >
                            {label}
                          </span>
                        );
                      })}
                    </div>
                    
                    {/* 厂家 */}
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-2 min-h-[20px]">
                      <FiTruck size={11} className="shrink-0 text-gray-300" />
                      <span className="truncate">{product.manufacturer || '未知厂家'}</span>
                    </div>
                    
                    {/* flex-1 撑开，保证价格区域底部对齐 */}
                    <div className="flex-1" />
                    
                    {/* 价格区域 - 底部固定 */}
                    <div className="pt-2.5 border-t border-gray-100/80">
                      <div className="flex items-end justify-between">
                        <div>
                          <div className="text-[10px] text-gray-400 mb-0.5">
                            {product.priceAssemble && product.priceAssemble < (product.priceCurrent || 0) ? '活动价' : '批发价'}
                          </div>
                          <div className="flex items-baseline gap-1.5">
                            {product.priceAssemble && product.priceAssemble < (product.priceCurrent || 0) ? (
                              <>
                                <span className="text-xl font-extrabold text-red-500">
                                  ¥{product.priceAssemble}
                                </span>
                                <span className="text-[12px] text-gray-400 line-through">
                                  ¥{product.priceCurrent}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="text-xl font-extrabold text-red-500">
                                  ¥{product.priceCurrent || '-'}
                                </span>
                                {product.priceRetail && product.priceRetail > (product.priceCurrent || 0) && (
                                  <span className="text-[11px] text-gray-400 line-through">
                                    ¥{product.priceRetail}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            const activePlatforms = platforms.filter(p => p.bindStatus === 1 && p.loginStatus === 1);
                            if (activePlatforms.length === 0) {
                              alert('请先绑定并登录至少一个采购平台');
                              navigate('/profile?tab=account');
                              return;
                            }
                            const taskId = `compare_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                            sendToExtension("BATCH_FETCH", {
                              apiType: "search",
                              taskId,
                              platforms: activePlatforms,
                              taskData: [product.productName || product.commonName]
                            });
                          }}
                          className="px-4 py-2 text-[12px] font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 transition-all"
                        >
                          比价
                        </motion.button>
                      </div>
                      
                      {/* 供应商 */}
                      <div className="flex items-center mt-2 text-[11px] text-gray-400 truncate">
                        <span className="truncate">{product.shopName}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        
        {/* 加载更多 */}
        {sortedProductList.length > 0 && (
          <div ref={loadMoreRef} className="py-8 text-center">
            {loadingMore ? (
              <div className="flex items-center justify-center gap-2 text-gray-500">
                <FiRefreshCw className="animate-spin" size={18} />
                <span className="text-sm">加载中...</span>
              </div>
            ) : hasMore ? (
              <button 
                onClick={loadMore}
                className="px-8 py-2.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-full hover:bg-blue-100 transition-colors border border-blue-100"
              >
                加载更多 ({sortedProductList.length - displayCount} 件)
              </button>
            ) : (
              <span className="text-sm text-gray-400 bg-gray-100 px-4 py-2 rounded-full">
                已显示全部 {sortedProductList.length} 件
              </span>
            )}
          </div>
        )}
        
        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 border-4 border-blue-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
            </div>
            <p className="mt-5 text-gray-600 font-medium">正在获取比价数据...</p>
          </div>
        )}
        
        {/* 空状态 */}
        {!loading && productList.length === 0 && (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-gray-100 to-gray-50 rounded-full flex items-center justify-center shadow-inner">
              <FiShoppingBag className="w-12 h-12 text-gray-300" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">开始搜索药品</h3>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto">
              绑定采购平台后，可同时从多个平台搜索比价
            </p>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/profile?tab=account')}
              className="px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-2xl font-semibold shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all"
            >
              绑定采购平台
            </motion.button>
          </div>
        )}
      </div>

      {/* 返回顶部 */}
      <AnimatePresence>
        {showBackTop && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 z-50 p-3.5 bg-white rounded-2xl shadow-xl border border-gray-100 text-gray-500 hover:text-blue-500 hover:border-blue-200 hover:shadow-2xl transition-all"
          >
            <FiChevronUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;
