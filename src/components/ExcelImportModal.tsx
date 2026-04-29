/**
 * 修改说明：
 * 1. 优化字体和整体颜色，使用浅色主题
 * 2. 调整文字颜色，确保清晰可读
 * 3. 修改背景和边框颜色
 * 4. 优化上传按钮和文件列表样式
 */

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiUpload, FiFileText, FiX, FiTrash2, FiCheckCircle, FiDownload } from 'react-icons/fi';
import * as XLSX from 'xlsx';

interface ExcelImportModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (files: UploadedFile[]) => void;
}

export interface UploadedFile {
  file: File;
  type: 'template' | 'custom';
  data: CompareItem[];
}

export interface CompareItem {
  id: string;
  name: string;
  spec: string;
  manufacturer: string;
  price: number;
  barcode?: string;
  purchaseCount?: number;
}



/** 生成并下载 Excel 模板 */
function downloadTemplate() {
  const wb = XLSX.utils.book_new();
  const sample = [
    ['条形码', '品名', '厂家', '规格', '购买数', '最近采购价'],
    ['6931234567890', '感冒灵颗粒', '999药业', '10g*10袋', 100, 13],
    ['', '', '', '', '', ''],
  ];
  const ws = XLSX.utils.aoa_to_sheet(sample);
  // 列宽
  ws['!cols'] = [
    { wch: 16 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 8 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, '商品比价模板');
  XLSX.writeFile(wb, '商品比价模板.xlsx');
}

export default function ExcelImportModal({ open, onClose, onConfirm }: ExcelImportModalProps) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const templateInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);

  const parseFile = useCallback((file: File, type: 'template' | 'custom'): Promise<UploadedFile> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target?.result, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

          // 跳过表头行，解析为 CompareItem
          const items: CompareItem[] = [];
          for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0) continue;
            const [barcode, name, manufacturer, spec, purchaseCount, price] = row;
            if (!name || !manufacturer || !spec) continue; // 必填字段跳过
            items.push({
              id: `${name}-${spec}-${i}`,
              name: String(name).trim(),
              spec: String(spec).trim(),
              manufacturer: String(manufacturer).trim(),
              price: Number(price) || 0,
              barcode: barcode ? String(barcode).trim() : undefined,
              purchaseCount: purchaseCount ? Number(purchaseCount) : undefined,
            });
          }
          resolve({ file, type, data: items });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }, []);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>, type: 'template' | 'custom') => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const newFiles: UploadedFile[] = [];
    for (const f of selected) {
      if (!f.name.match(/\.(xlsx|xls|csv)$/i)) {
        alert(`文件 "${f.name}" 不是有效的 Excel 文件`);
        continue;
      }
      try {
        const parsed = await parseFile(f, type);
        newFiles.push(parsed);
      } catch {
        alert(`文件 "${f.name}" 解析失败`);
      }
    }

    setFiles(prev => [...prev, ...newFiles]);
    // 清空 input 以允许重复选择同一文件
    if (e.target) e.target.value = '';
  }, [parseFile]);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setFiles([]);
  };

  const handleClose = () => {
    if (files.length > 0) {
      setShowConfirmClose(true);
    } else {
      onClose();
    }
  };

  const confirmClose = () => {
    setFiles([]);
    setShowConfirmClose(false);
    onClose();
  };

  const handleConfirm = () => {
    onConfirm(files);
  };

  const templateCount = files.filter(f => f.type === 'template').length;
  const customCount = files.filter(f => f.type === 'custom').length;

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
            onClick={handleClose}
          />
          {/* 弹窗 */}
          <div className="fixed inset-0 flex items-center justify-center z-[101] px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-white w-full max-w-lg rounded-xl overflow-hidden shadow-xl border border-slate-200"
              onClick={e => e.stopPropagation()}
            >
              {/* 标题 */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <FiUpload className="text-blue-500" size={18} />
                  </div>
                  <h3 className="text-base font-semibold text-slate-800">上传表格</h3>
                </div>
                <button onClick={handleClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all">
                  <FiX size={18} />
                </button>
              </div>

              {/* 内容 */}
              <div className="px-5 py-5 space-y-5 max-h-[65vh] overflow-y-auto">
                {/* 说明 */}
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <p className="text-sm text-slate-700 mb-3">您可以使用以下两种方式导入商品（最多 50 条）：</p>
                  <ol className="space-y-3 text-sm text-slate-600">
                    <li className="flex gap-2">
                      <span className="shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs flex items-center justify-center font-medium">1</span>
                      <div>
                        <span>使用系统提供的模板：</span>
                        <button
                          onClick={downloadTemplate}
                          className="text-blue-600 hover:text-blue-700 underline underline-offset-2 transition-colors inline-flex items-center gap-1"
                        >
                          <FiDownload size={12} />
                          下载 Excel 模板
                        </button>
                        <span>，按示例填写后直接上传。必填 <strong className="text-slate-800">品名、厂家、规格</strong>，条形码/购买数/最近采购价可空。</span>
                      </div>
                    </li>
                    <li className="flex gap-2">
                      <span className="shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs flex items-center justify-center font-medium">2</span>
                      <div>
                        <span>自定义 Excel 文件：上传任意 Excel 文件后需手动进行字段映射。映射时 <strong className="text-slate-800">品名、厂家、规格</strong> 不能为空。</span>
                      </div>
                    </li>
                  </ol>
                </div>

                {/* 上传按钮 */}
                <div className="grid grid-cols-2 gap-3">
                  <input
                    ref={templateInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    multiple
                    className="hidden"
                    onChange={e => handleFileChange(e, 'template')}
                  />
                  <button
                    onClick={() => templateInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-blue-200 bg-blue-50 hover:bg-blue-100 hover:border-blue-300 transition-all group"
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                      <FiFileText className="text-blue-500" size={18} />
                    </div>
                    <span className="text-xs text-blue-600 font-medium">上传模板格式 Excel</span>
                    <span className="text-[10px] text-slate-500">按模板填写的文件</span>
                  </button>

                  <input
                    ref={customInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    multiple
                    className="hidden"
                    onChange={e => handleFileChange(e, 'custom')}
                  />
                  <button
                    onClick={() => customInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400 transition-all group"
                  >
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center group-hover:bg-slate-300 transition-colors">
                      <FiUpload className="text-slate-600" size={18} />
                    </div>
                    <span className="text-xs text-slate-700 font-medium">自定义 Excel 导入</span>
                    <span className="text-[10px] text-slate-500">任意格式的 Excel 文件</span>
                  </button>
                </div>

                {/* 已上传文件列表 */}
                {files.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">
                        已上传 <span className="text-slate-800 font-medium">{files.length}</span> 个文件
                        {templateCount > 0 && <span className="ml-2 text-blue-600">模板 {templateCount}</span>}
                        {customCount > 0 && <span className="ml-1 text-slate-600">自定义 {customCount}</span>}
                      </span>
                      <button
                        onClick={clearAll}
                        className="flex items-center gap-1 text-[11px] text-red-500 hover:text-red-600 transition-colors"
                      >
                        <FiTrash2 size={12} /> 清空全部
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {files.map((f, i) => (
                        <motion.div
                          key={`${f.file.name}-${i}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FiCheckCircle className={`shrink-0 ${f.type === 'template' ? 'text-blue-500' : 'text-slate-500'}`} size={14} />
                            <span className="text-xs text-slate-700 truncate">{f.file.name}</span>
                            <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded font-medium ${f.type === 'template' ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-600'}`}>
                              {f.type === 'template' ? '模板' : '自定义'}
                            </span>
                          </div>
                          <button onClick={() => removeFile(i)} className="shrink-0 p-1 text-slate-400 hover:text-red-500 transition-colors">
                            <FiX size={14} />
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 底部按钮 */}
              <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-slate-200 bg-slate-50">
                <button
                  onClick={handleClose}
                  className="px-5 py-2 rounded-lg text-sm text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all"
                >
                  取消
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={files.length === 0}
                  className={`px-5 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                    files.length > 0
                      ? 'text-white bg-blue-600 hover:bg-blue-700'
                      : 'text-slate-400 bg-slate-200 cursor-not-allowed'
                  }`}
                >
                  <FiCheckCircle size={16} />
                  确定
                </button>
              </div>
            </motion.div>
          </div>

          {/* 二次确认 */}
          <AnimatePresence>
            {showConfirmClose && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/20 z-[110]"
                  onClick={() => setShowConfirmClose(false)}
                />
                <div className="fixed inset-0 flex items-center justify-center z-[111] px-6">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white w-full max-w-xs rounded-xl p-5 shadow-xl border border-slate-200"
                  >
                    <p className="text-sm text-slate-700 text-center mb-4">
                      已有 <span className="text-blue-600 font-medium">{files.length}</span> 个文件待处理，关闭将清空，确认关闭？
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowConfirmClose(false)}
                        className="flex-1 py-2 rounded-lg text-sm text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-all"
                      >
                        继续编辑
                      </button>
                      <button
                        onClick={confirmClose}
                        className="flex-1 py-2 rounded-lg text-sm text-white bg-red-500 hover:bg-red-600 transition-all"
                      >
                        确认关闭
                      </button>
                    </div>
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}