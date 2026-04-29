/**
 * 修改说明：
 * 1. 将深色主题改为浅色主题
 * 2. 优化字体颜色，确保清晰可读
 * 3. 调整表格样式，使用浅色背景
 * 4. 修改按钮样式，使用蓝色主色调
 * 5. 调整状态标签颜色
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { FiFileText, FiDownload, FiActivity, FiBox } from 'react-icons/fi';

const Records = () => {
  const [loadingMore, setLoadingMore] = useState(false);

  const handleLoadMore = () => {
    setLoadingMore(true);
    // TODO: 接入真实分页 API
    setTimeout(() => setLoadingMore(false), 1000);
  };

  return (
    <div className="w-full relative z-10 pb-8">
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 flex items-center">
            <div className="w-1 h-5 sm:w-1.5 sm:h-6 bg-blue-500 rounded-full mr-2 sm:mr-3"></div>
            批量采购记录
          </h2>
          <p className="text-slate-500 text-sm mt-1 ml-3 sm:ml-4">查看历史采购订单和物流状态</p>
        </div>
        <button className="w-full sm:w-auto px-5 py-2.5 text-sm text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 hover:border-blue-300 transition-all flex items-center justify-center">
          <FiDownload className="mr-2" size={16} /> 导出报表
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm"
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 text-sm bg-slate-50">
                <th className="p-4 font-medium tracking-wide">订单追踪码</th>
                <th className="p-4 font-medium tracking-wide">核心物资信息</th>
                <th className="p-4 font-medium tracking-wide">批次基数</th>
                <th className="p-4 font-medium tracking-wide">结算总额</th>
                <th className="p-4 font-medium tracking-wide">链路状态</th>
                <th className="p-4 font-medium tracking-wide">操作终端</th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1 — TODO: 接入真实分页 API，当前为静态示例数据 */}
              <motion.tr 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.1 }}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors text-sm text-slate-700 group"
              >
                <td className="p-4 font-mono text-blue-600">
                  <span className="flex items-center"><FiActivity className="mr-2 opacity-50" /> PO-20231024-001</span>
                </td>
                <td className="p-4">
                  <div className="font-medium text-slate-800 group-hover:text-blue-600 transition-colors">999 感冒灵颗粒 10g*9袋/盒</div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center"><FiBox className="mr-1" /> 华润三九医药股份有限公司</div>
                </td>
                <td className="p-4 font-mono text-slate-700">50 <span className="text-xs text-slate-500">盒</span></td>
                <td className="p-4 font-medium text-emerald-600 text-lg">¥600.00</td>
                <td className="p-4">
                  <span className="bg-emerald-50 border border-emerald-200 text-emerald-600 px-3 py-1.5 rounded-md text-xs font-medium">已完成</span>
                </td>
                <td className="p-4">
                  <button className="text-blue-600 hover:text-blue-700 font-medium transition-colors">系统追溯</button>
                </td>
              </motion.tr>
              
              {/* Row 2 */}
              <motion.tr 
                initial={{ opacity: 0, x: -10 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.2 }}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors text-sm text-slate-700 group"
              >
                <td className="p-4 font-mono text-blue-600">
                  <span className="flex items-center"><FiActivity className="mr-2 opacity-50" /> PO-20231025-089</span>
                </td>
                <td className="p-4">
                  <div className="font-medium text-slate-800 group-hover:text-blue-600 transition-colors">白云山 小柴胡颗粒 10g*10袋/盒</div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center"><FiBox className="mr-1" /> 广州白云山医药集团</div>
                </td>
                <td className="p-4 font-mono text-slate-700">200 <span className="text-xs text-slate-500">盒</span></td>
                <td className="p-4 font-medium text-emerald-600 text-lg">¥2698.00</td>
                <td className="p-4">
                  <span className="bg-blue-50 border border-blue-200 text-blue-600 px-3 py-1.5 rounded-md text-xs font-medium flex items-center w-fit">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1.5 animate-pulse"></span>
                    运输节点中
                  </span>
                </td>
                <td className="p-4">
                  <button className="text-blue-600 hover:text-blue-700 font-medium transition-colors">监控物流</button>
                </td>
              </motion.tr>
            </tbody>
          </table>
        </div>
        
        <div className="p-4 flex justify-center bg-slate-50 border-t border-slate-200">
          <button onClick={handleLoadMore} disabled={loadingMore} className="text-slate-600 text-sm hover:text-blue-600 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
            <FiFileText className={`mr-2 ${loadingMore ? 'animate-spin' : ''}`} /> {loadingMore ? '加载中...' : '加载历史记录'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Records;