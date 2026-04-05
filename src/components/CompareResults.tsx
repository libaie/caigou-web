import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiArrowUp, FiArrowDown, FiCheck, FiX, FiLoader, FiExternalLink } from 'react-icons/fi';

// ==========================================
// 类型定义
// ==========================================

export interface CompareResultItem {
  id: string;
  platform: string;         // 平台名称（如"药师帮"）
  platformId: string;       // 平台ID（如"ysbang"）
  name: string;             // 药品名称
  price: number;            // 价格
  stock: string;            // 库存状态
  spec?: string;            // 规格
  manufacturer?: string;    // 厂家
  originalData?: any;       // 原始数据
}

export interface PlatformStatus {
  platformId: string;
  platformName: string;
  status: 'pending' | 'loading' | 'success' | 'error';
  itemCount: number;
  error?: string;
}

export interface ProductCompareResult {
  keyword: string;
  items: CompareResultItem[];
  platformStatuses: PlatformStatus[];
  loading: boolean;
}

interface CompareResultsProps {
  results: ProductCompareResult[];
  onRemoveProduct?: (keyword: string) => void;
}

type SortField = 'price' | 'platform' | 'stock';
type SortOrder = 'asc' | 'desc';

// ==========================================
// 平台颜色配置
// ==========================================

const PLATFORM_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'ysbang': { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
  'yaoex': { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
  'xmyc': { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30' },
  'ybm100': { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
  'yyc': { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  'mhyy': { bg: 'bg-pink-500/10', text: 'text-pink-400', border: 'border-pink-500/30' },
  'default': { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/30' },
};

const getPlatformColor = (platformId: string) => {
  return PLATFORM_COLORS[platformId] || PLATFORM_COLORS['default'];
};

// ==========================================
// 单个比价结果卡片
// ==========================================

const ResultCard: React.FC<{ 
  item: CompareResultItem; 
  rank: number;
  isLowest: boolean;
}> = ({ item, rank, isLowest }) => {
  const color = getPlatformColor(item.platformId);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.03 }}
      className={`relative flex items-center justify-between p-4 rounded-xl border transition-all hover:bg-white/[0.02] ${
        isLowest 
          ? 'bg-emerald-500/5 border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]' 
          : 'bg-white/5 border-white/10'
      }`}
    >
      {/* 排名标记 */}
      <div className={`absolute -left-2 -top-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
        rank === 0 ? 'bg-emerald-500 text-white' : 
        rank === 1 ? 'bg-amber-500 text-white' : 
        rank === 2 ? 'bg-orange-500 text-white' : 
        'bg-slate-600 text-slate-300'
      }`}>
        {rank + 1}
      </div>

      <div className="flex-1 min-w-0 ml-2">
        {/* 平台标签 */}
        <div className="flex items-center gap-2 mb-1">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${color.bg} ${color.text} ${color.border} border`}>
            {item.platform}
          </span>
          {isLowest && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              最低价
            </span>
          )}
        </div>

        {/* 商品名称 */}
        <p className="text-sm text-slate-200 font-medium truncate pr-4">
          {item.name}
        </p>

        {/* 规格/厂家 */}
        {(item.spec || item.manufacturer) && (
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {[item.spec, item.manufacturer].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* 库存状态 */}
        <span className={`text-xs px-2 py-1 rounded-md ${
          item.stock === '有货' || item.stock === '现货' 
            ? 'bg-emerald-500/10 text-emerald-400' 
            : item.stock === '无货' || item.stock === '缺货'
            ? 'bg-red-500/10 text-red-400'
            : 'bg-slate-500/10 text-slate-400'
        }`}>
          {item.stock || '未知'}
        </span>

        {/* 价格 */}
        <div className="text-right min-w-[80px]">
          <span className={`text-lg font-bold font-mono ${
            isLowest ? 'text-emerald-400' : 'text-slate-200'
          }`}>
            ¥{item.price.toFixed(2)}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

// ==========================================
// 平台采集状态
// ==========================================

const PlatformStatusBadge: React.FC<{ status: PlatformStatus }> = ({ status }) => {
  const color = getPlatformColor(status.platformId);

  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] ${color.bg} ${color.border} border`}>
      {status.status === 'pending' && (
        <>
          <span className="w-2 h-2 rounded-full bg-slate-500" />
          <span className="text-slate-400">{status.platformName}</span>
        </>
      )}
      {status.status === 'loading' && (
        <>
          <FiLoader className="animate-spin text-cyan-400" size={12} />
          <span className="text-cyan-400">{status.platformName}</span>
        </>
      )}
      {status.status === 'success' && (
        <>
          <FiCheck className="text-emerald-400" size={12} />
          <span className={color.text}>{status.platformName}</span>
          <span className="text-slate-500">({status.itemCount})</span>
        </>
      )}
      {status.status === 'error' && (
        <>
          <FiX className="text-red-400" size={12} />
          <span className="text-red-400">{status.platformName}</span>
        </>
      )}
    </div>
  );
};

// ==========================================
// 单商品比价结果面板
// ==========================================

const ProductComparePanel: React.FC<{
  result: ProductCompareResult;
  onRemove?: () => void;
}> = ({ result, onRemove }) => {
  const [sortField, setSortField] = useState<SortField>('price');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // 排序后的结果
  const sortedItems = useMemo(() => {
    const items = [...result.items];
    items.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'platform':
          comparison = a.platform.localeCompare(b.platform);
          break;
        case 'stock':
          const stockOrder: Record<string, number> = { '有货': 0, '现货': 0, '未知': 1, '无货': 2, '缺货': 2 };
          comparison = (stockOrder[a.stock] ?? 1) - (stockOrder[b.stock] ?? 1);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return items;
  }, [result.items, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const lowestPrice = sortedItems.length > 0 ? sortedItems[0].price : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel p-5 rounded-2xl border border-white/10 relative overflow-hidden"
    >
      {/* 背景装饰 */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-cyan-500/5 rounded-full blur-[60px] pointer-events-none" />

      <div className="relative z-10">
        {/* 标题栏 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-1 h-6 bg-cyan-400 rounded-full shadow-[0_0_10px_rgba(0,240,255,0.8)]" />
            <h3 className="text-lg font-bold text-slate-100">{result.keyword}</h3>
            {result.loading && (
              <span className="flex items-center gap-1 text-xs text-cyan-400">
                <FiLoader className="animate-spin" size={12} />
                采集中...
              </span>
            )}
          </div>
          {onRemove && (
            <button
              onClick={onRemove}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
            >
              <FiX size={16} />
            </button>
          )}
        </div>

        {/* 平台状态 */}
        <div className="flex flex-wrap gap-2 mb-4">
          {result.platformStatuses.map(ps => (
            <PlatformStatusBadge key={ps.platformId} status={ps} />
          ))}
        </div>

        {/* 排序控制 */}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-slate-500">排序：</span>
          {(['price', 'platform', 'stock'] as SortField[]).map(field => (
            <button
              key={field}
              onClick={() => toggleSort(field)}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-all ${
                sortField === field 
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' 
                  : 'bg-white/5 text-slate-400 border border-transparent hover:bg-white/10'
              }`}
            >
              {field === 'price' && '价格'}
              {field === 'platform' && '平台'}
              {field === 'stock' && '库存'}
              {sortField === field && (
                sortOrder === 'asc' ? <FiArrowUp size={10} /> : <FiArrowDown size={10} />
              )}
            </button>
          ))}
        </div>

        {/* 结果列表 */}
        {sortedItems.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">
              {result.loading ? '正在采集数据...' : '暂无采集结果'}
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            <AnimatePresence>
              {sortedItems.map((item, index) => (
                <ResultCard
                  key={item.id}
                  item={item}
                  rank={index}
                  isLowest={item.price === lowestPrice && index === 0}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* 统计信息 */}
        {sortedItems.length > 0 && (
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-500">
            <span>共 {sortedItems.length} 条结果</span>
            <span>
              最低价 <span className="text-emerald-400 font-bold">¥{lowestPrice.toFixed(2)}</span>
              {' · '}
              最高价 <span className="text-red-400 font-bold">¥{sortedItems[sortedItems.length - 1].price.toFixed(2)}</span>
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// ==========================================
// 主组件
// ==========================================

export const CompareResults: React.FC<CompareResultsProps> = ({ results, onRemoveProduct }) => {
  if (results.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {results.map((result, index) => (
        <ProductComparePanel
          key={result.keyword}
          result={result}
          onRemove={onRemoveProduct ? () => onRemoveProduct(result.keyword) : undefined}
        />
      ))}
    </div>
  );
};

export default CompareResults;
