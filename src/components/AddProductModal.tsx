/**
 * 修改说明：
 * 1. 移除搜索功能，改为简单的手动添加商品表单
 * 2. 美化弹窗样式，使用浅色主题
 * 3. 保留取消和确定按钮
 * 4. 优化字体和整体颜色
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiX, FiPlus, FiPackage } from 'react-icons/fi';
import type { CompareItem } from './ExcelImportModal';
export type { CompareItem };

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (item: CompareItem) => void;
  initialQuery?: string;
}

export default function AddProductModal({ open, onClose, onAdd, initialQuery }: AddProductModalProps) {
  const [name, setName] = useState('');
  const [spec, setSpec] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [price, setPrice] = useState('');

  // 打开时重置表单
  useEffect(() => {
    if (open) {
      setName(initialQuery || '');
      setSpec('');
      setManufacturer('');
      setPrice('');
    }
  }, [open, initialQuery]);

  const handleAdd = () => {
    if (!name.trim() || !spec.trim() || !manufacturer.trim()) {
      alert('请填写品名、规格和厂家');
      return;
    }

    const newItem: CompareItem = {
      id: `${name}-${spec}-${Date.now()}`,
      name: name.trim(),
      spec: spec.trim(),
      manufacturer: manufacturer.trim(),
      price: parseFloat(price) || 0,
    };

    onAdd(newItem);
    
    // 重置表单
    setName('');
    setSpec('');
    setManufacturer('');
    setPrice('');
  };

  const resetAndClose = () => {
    setName('');
    setSpec('');
    setManufacturer('');
    setPrice('');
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
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[100]"
            onClick={resetAndClose}
          />
          {/* 弹窗 */}
          <div className="fixed inset-0 flex items-center justify-center z-[101] px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-white w-full max-w-md rounded-xl overflow-hidden shadow-xl border border-slate-200"
              onClick={e => e.stopPropagation()}
            >
              {/* 标题 */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <FiPackage className="text-blue-500" size={18} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-800">添加商品</h3>
                </div>
                <button onClick={resetAndClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all">
                  <FiX size={18} />
                </button>
              </div>

              {/* 内容 */}
              <div className="px-5 py-5 space-y-4">
                {/* 品名 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">品名 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="请输入药品名称"
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>

                {/* 规格 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">规格 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={spec}
                    onChange={e => setSpec(e.target.value)}
                    placeholder="例如：0.25g×24粒"
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>

                {/* 厂家 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">厂家 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={manufacturer}
                    onChange={e => setManufacturer(e.target.value)}
                    placeholder="请输入生产厂家"
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>

                {/* 最近采购价 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">最近采购价</label>
                  <input
                    type="number"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    className="w-full px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              {/* 底部 */}
              <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-slate-200 bg-slate-50">
                <button
                  onClick={resetAndClose}
                  className="px-5 py-2 rounded-lg text-sm text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all"
                >
                  取消
                </button>
                <button
                  onClick={handleAdd}
                  className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-all flex items-center gap-1.5"
                >
                  <FiPlus size={16} />
                  添加
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}