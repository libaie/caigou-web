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
    <div className="w-full relative z-10 pb-20">
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100 flex items-center">
            <div className="w-1 h-5 sm:w-1.5 sm:h-6 bg-purple-500 rounded-full mr-2 sm:mr-3 shadow-[0_0_10px_rgba(168,85,247,0.8)]"></div>
            批量采购记录
          </h2>
        </div>
        <button className="w-full sm:w-auto glass-button px-5 py-2.5 text-xs sm:text-sm text-cyan-400 hover:text-slate-900 hover:bg-cyan-400 transition-all flex items-center justify-center shadow-[0_0_15px_rgba(0,240,255,0.2)]">
          <FiDownload className="mr-2" size={16} /> 导出全息报表
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel overflow-hidden relative shadow-2xl"
      >
        <div className="absolute top-0 left-[20%] w-[300px] h-full bg-cyan-500/5 blur-[100px] pointer-events-none" />
        <div className="absolute top-0 right-[20%] w-[300px] h-full bg-purple-500/5 blur-[100px] pointer-events-none" />

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-sm bg-white/5 backdrop-blur-md">
                <th className="p-5 font-medium tracking-wide">订单追踪码</th>
                <th className="p-5 font-medium tracking-wide">核心物资信息</th>
                <th className="p-5 font-medium tracking-wide">批次基数</th>
                <th className="p-5 font-medium tracking-wide">结算总额</th>
                <th className="p-5 font-medium tracking-wide">链路状态</th>
                <th className="p-5 font-medium tracking-wide">操作终端</th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1 — TODO: 接入真实分页 API，当前为静态示例数据 */}
              <motion.tr 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.1 }}
                className="border-b border-white/5 hover:bg-white/10 transition-colors text-sm text-slate-200 group"
              >
                <td className="p-5 font-mono text-cyan-300">
                  <span className="flex items-center"><FiActivity className="mr-2 opacity-50" /> PO-20231024-001</span>
                </td>
                <td className="p-5">
                  <div className="font-medium text-slate-100 group-hover:text-cyan-400 transition-colors">999 感冒灵颗粒 10g*9袋/盒</div>
                  <div className="text-xs text-slate-500 mt-1.5 flex items-center"><FiBox className="mr-1" /> 华润三九医药股份有限公司</div>
                </td>
                <td className="p-5 font-mono text-slate-300">50 <span className="text-xs text-slate-500">盒</span></td>
                <td className="p-5 font-medium text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 text-lg">¥600.00</td>
                <td className="p-5">
                  <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-3 py-1.5 rounded-md text-xs font-medium shadow-[0_0_10px_rgba(52,211,153,0.2)]">已完成</span>
                </td>
                <td className="p-5">
                  <button className="text-cyan-500 hover:text-cyan-300 font-medium transition-colors hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]">系统追溯</button>
                </td>
              </motion.tr>
              
              {/* Row 2 */}
              <motion.tr 
                initial={{ opacity: 0, x: -10 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: 0.2 }}
                className="border-b border-white/5 hover:bg-white/10 transition-colors text-sm text-slate-200 group"
              >
                <td className="p-5 font-mono text-cyan-300">
                  <span className="flex items-center"><FiActivity className="mr-2 opacity-50" /> PO-20231025-089</span>
                </td>
                <td className="p-5">
                  <div className="font-medium text-slate-100 group-hover:text-cyan-400 transition-colors">白云山 小柴胡颗粒 10g*10袋/盒</div>
                  <div className="text-xs text-slate-500 mt-1.5 flex items-center"><FiBox className="mr-1" /> 广州白云山医药集团</div>
                </td>
                <td className="p-5 font-mono text-slate-300">200 <span className="text-xs text-slate-500">盒</span></td>
                <td className="p-5 font-medium text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 text-lg">¥2698.00</td>
                <td className="p-5">
                  <span className="bg-blue-500/10 border border-blue-500/30 text-blue-400 px-3 py-1.5 rounded-md text-xs font-medium shadow-[0_0_10px_rgba(59,130,246,0.2)] flex items-center w-fit">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-1.5 animate-pulse"></span>
                    运输节点中
                  </span>
                </td>
                <td className="p-5">
                  <button className="text-cyan-500 hover:text-cyan-300 font-medium transition-colors hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]">监控物流</button>
                </td>
              </motion.tr>
            </tbody>
          </table>
        </div>
        
        <div className="p-5 flex justify-center bg-white/5 backdrop-blur-sm border-t border-white/10 relative z-10">
          <button onClick={handleLoadMore} disabled={loadingMore} className="text-slate-400 text-sm hover:text-cyan-400 transition-colors flex items-center hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] disabled:opacity-50 disabled:cursor-not-allowed">
            <FiFileText className={`mr-2 ${loadingMore ? 'animate-spin' : ''}`} /> {loadingMore ? '加载中...' : '加载历史区块记录'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Records;
