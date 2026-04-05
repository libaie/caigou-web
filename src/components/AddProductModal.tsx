import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiSearch, FiX, FiPlus } from 'react-icons/fi';
import type { CompareItem } from './ExcelImportModal';
export type { CompareItem };

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (item: CompareItem) => void;
  onRemove: (id: string) => void;
  addedIds: string[];
  initialQuery?: string;
}

// 模拟搜索结果（后续替换为真实 API）
const MOCK_PRODUCTS: CompareItem[] = [
  { id: '1', name: '阿莫西林胶囊', spec: '0.25g×24粒', manufacturer: '华北制药', price: 12.8 },
  { id: '2', name: '阿莫西林胶囊', spec: '0.5g×20粒', manufacturer: '石药集团', price: 15.5 },
  { id: '3', name: '布洛芬缓释胶囊', spec: '0.3g×20粒', manufacturer: '中美史克', price: 22.0 },
  { id: '4', name: '布洛芬片', spec: '0.2g×100片', manufacturer: '东北制药', price: 8.5 },
  { id: '5', name: '复方氨酚烷胺胶囊', spec: '12粒', manufacturer: '仁和药业', price: 16.0 },
  { id: '6', name: '连花清瘟胶囊', spec: '0.35g×36粒', manufacturer: '以岭药业', price: 14.8 },
  { id: '7', name: '板蓝根颗粒', spec: '10g×20袋', manufacturer: '白云山', price: 18.5 },
  { id: '8', name: '感冒灵颗粒', spec: '10g×9袋', manufacturer: '华润三九', price: 13.2 },
  { id: '9', name: '头孢克肟分散片', spec: '50mg×6片', manufacturer: '广药集团', price: 25.0 },
  { id: '10', name: '头孢克肟胶囊', spec: '100mg×6粒', manufacturer: '齐鲁制药', price: 32.0 },
];

export default function AddProductModal({ open, onClose, onAdd, onRemove, addedIds, initialQuery }: AddProductModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CompareItem[]>([]);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addedSet = new Set(addedIds);

  // 打开时自动填入搜索词并搜索
  useEffect(() => {
    if (open && initialQuery) {
      setQuery(initialQuery);
      setSearched(true);
      const filtered = MOCK_PRODUCTS.filter(p =>
        p.name.includes(initialQuery) || p.spec.includes(initialQuery) || p.manufacturer.includes(initialQuery)
      );
      setResults(filtered);
    } else if (open) {
      setQuery('');
      setResults([]);
      setSearched(false);
    }
  }, [open, initialQuery]);

  // 打开时聚焦输入框
  useEffect(() => {
    if (open && !initialQuery) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, initialQuery]);

  const handleSearch = useCallback(() => {
    const q = query.trim();
    if (!q) return;
    setSearched(true);
    const filtered = MOCK_PRODUCTS.filter(p =>
      p.name.includes(q) || p.spec.includes(q) || p.manufacturer.includes(q)
    );
    setResults(filtered);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const resetAndClose = () => {
    setQuery('');
    setResults([]);
    setSearched(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* 遮罩 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            onClick={resetAndClose}
          />
          {/* 弹窗 */}
          <div className="fixed inset-0 flex items-center justify-center z-[101] px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="glass-panel w-full max-w-2xl rounded-2xl overflow-hidden max-h-[80vh] flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              {/* 标题 */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <FiSearch className="text-emerald-400" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-200">添加商品</h3>
                </div>
                <button onClick={resetAndClose} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/10 transition-all">
                  <FiX size={18} />
                </button>
              </div>

              {/* 内容 */}
              <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1 min-h-0">
                {/* 搜索框 */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input
                      ref={inputRef}
                      type="text"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="请输入药品名称、规格或厂家"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/20 transition-all"
                    />
                  </div>
                  <button
                    onClick={handleSearch}
                    className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-900 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.3)] transition-all shrink-0"
                  >
                    搜索
                  </button>
                </div>

                {/* 搜索结果 */}
                {searched && (
                  <div className="space-y-2">
                    <span className="text-xs text-slate-400">
                      搜索结果 <span className="text-slate-300 font-medium">{results.length}</span> 条
                    </span>
                    {results.length === 0 ? (
                      <div className="py-10 text-center">
                        <p className="text-sm text-slate-500">未找到相关商品</p>
                        <p className="text-xs text-slate-600 mt-1">请尝试其他关键词</p>
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-52 overflow-y-auto">
                        {results.map(item => {
                          const inList = addedSet.has(item.id);
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 transition-all"
                            >
                              <div className="min-w-0 flex-1 mr-3">
                                <p className="text-sm text-slate-200 font-medium truncate">{item.name}</p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {item.spec} · {item.manufacturer}
                                  <span className="ml-2 text-emerald-400 font-medium">¥{item.price.toFixed(2)}</span>
                                </p>
                              </div>
                              <button
                                onClick={() => inList ? onRemove(item.id) : onAdd(item)}
                                className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                  inList
                                    ? 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/40'
                                    : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/20 hover:border-cyan-500/40'
                                }`}
                              >
                                {inList ? <><FiX size={12} /> 取消添加</> : <><FiPlus size={12} /> 添加至比价列表</>}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 底部 */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 shrink-0">
                <button
                  onClick={resetAndClose}
                  className="px-5 py-2 rounded-xl text-sm text-slate-400 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-slate-200 transition-all"
                >
                  取消
                </button>
                <button
                  onClick={resetAndClose}
                  className="px-5 py-2 rounded-xl text-sm font-medium text-slate-900 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all"
                >
                  确定
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
