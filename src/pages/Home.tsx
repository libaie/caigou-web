import { useState } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiZap, FiShoppingBag, FiActivity } from 'react-icons/fi';

const Home = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    // TODO: 跳转到搜索结果页，暂时跳 group-buy 或触发 API
    navigate(`/group-buy?q=${encodeURIComponent(q)}`);
  };

// TODO: 接入真实 API 获取今日采购清单数量
  const stats = [
    { icon: FiShoppingBag, label: '今日采购清单', value: '--', color: 'from-cyan-500 to-blue-500', glow: 'shadow-[0_0_30px_rgba(0,240,255,0.15)]' },
    { icon: FiActivity, label: '系统实时报价', value: '--', color: 'from-purple-500 to-pink-500', glow: 'shadow-[0_0_30px_rgba(168,85,247,0.15)]' },
    { icon: FiZap, label: '已为您节省', value: '--', color: 'from-emerald-400 to-teal-500', glow: 'shadow-[0_0_30px_rgba(52,211,153,0.15)]' }
  ];

  // TODO: 接入真实搜索结果 API，当前为静态示例数据
  const products = [
    { id: 1, name: '999 感冒灵颗粒 10g*9袋/盒', price: '¥12.00', tag: '热销', color: 'red' },
    { id: 2, name: '白云山 小柴胡颗粒 10g*10袋/盒', price: '¥13.49', tag: '热销', color: 'red' },
    { id: 3, name: '太极 藿香正气口服液 10ml*10支/盒', price: '¥15.00', tag: '热销', color: 'red' },
    { id: 4, name: '布洛芬缓释胶囊 0.3g*24粒/盒', price: '¥18.50', tag: '热销', color: 'red' },
    { id: 5, name: '江中 健胃消食片 0.8g*32片/盒', price: '¥10.80', tag: '折扣', color: 'cyan' },
    { id: 6, name: '连花清瘟胶囊 0.35g*36粒/盒', price: '¥14.50', tag: '推荐', color: 'purple' },
  ];

  return (
    <div className="w-full relative z-10 pb-20">
      {/* 沉浸式搜索控制台 */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="glass-panel p-6 sm:p-8 mb-8 sm:mb-12 flex flex-col items-center justify-center border-t border-white/20 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px]" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-[80px]" />
        
        <h1 className="text-xl sm:text-3xl font-bold mb-6 sm:mb-8 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 drop-shadow-[0_0_15px_rgba(0,240,255,0.4)] flex items-center text-center">
          <FiZap className="mr-2 sm:mr-3 text-cyan-400 shrink-0" />
          全网药品极速检索
        </h1>

        <form onSubmit={handleSearch} className="w-full max-w-4xl relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
          <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-white/10 p-1.5 sm:p-1 shadow-inner gap-2 sm:gap-0">
            <div className="hidden sm:flex pl-5 pr-2">
              <FiSearch className="text-slate-400 group-hover:text-cyan-400 transition-colors" size={22} />
            </div>
            <input 
              type="text" 
              placeholder="搜索商品名称、厂家等..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-12 sm:h-14 bg-transparent text-slate-200 placeholder-slate-500 focus:outline-none text-base sm:text-lg font-light px-4 sm:px-0"
            />
            <button type="submit" className="h-12 px-8 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-900 font-bold rounded-xl shadow-[0_0_20px_rgba(0,240,255,0.3)] transition-all hover:shadow-[0_0_30px_rgba(0,240,255,0.6)] hover:scale-105 active:scale-95 flex items-center justify-center whitespace-nowrap">
              <FiSearch className="sm:hidden mr-2" />
              <span>立即搜索</span>
            </button>
          </div>
        </form>
      </motion.div>

      {/* 快捷数据面板 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-12">
        {stats.map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.1 }}
            whileHover={{ y: -5, scale: 1.02 }}
            className={`glass-panel p-6 border-l-4 ${stat.glow} flex items-center justify-between border-t-white/10 border-r-white/10 border-b-white/10 border-l-transparent relative overflow-hidden`}
          >
            <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${stat.color}`} />
            <div>
              <p className="text-slate-400 text-sm font-medium mb-1">{stat.label}</p>
              <h3 className="text-3xl font-bold text-slate-100 font-mono tracking-tight">{stat.value}</h3>
            </div>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-br ${stat.color} bg-opacity-10 shadow-inner`}>
              <stat.icon size={24} className="text-white drop-shadow-md" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* 热销商品板块 */}
      <div className="mb-6 sm:mb-8 flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-100 flex items-center">
          <div className="w-1 h-5 sm:w-1.5 sm:h-6 bg-cyan-400 rounded-full mr-2 sm:mr-3 shadow-[0_0_10px_rgba(0,240,255,0.8)]"></div>
          智能推荐商品
        </h2>
        <button className="text-cyan-400 hover:text-cyan-300 text-xs sm:text-sm flex items-center hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.8)] transition-all">
          全部 <span className="ml-1">→</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {products.map((product, index) => (
          <motion.div 
            key={product.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + index * 0.1, ease: "easeOut" }}
            whileHover={{ y: -8 }}
            className="glass-panel group flex flex-col overflow-hidden hover:border-cyan-500/30 transition-all duration-300 hover:shadow-[0_15px_30px_-10px_rgba(0,240,255,0.2)]"
          >
            {/* 商品图片占位（带呼吸光效） */}
            <div className="h-32 sm:h-48 bg-slate-900/50 relative overflow-hidden flex items-center justify-center">
              {/* 标签 */}
              <div className={`absolute top-2 left-2 sm:top-3 sm:left-3 text-slate-900 text-[10px] sm:text-xs font-bold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md z-10 shadow-lg backdrop-blur-md ${
                product.color === 'red' ? 'bg-gradient-to-r from-red-500 to-rose-400' :
                product.color === 'cyan' ? 'bg-gradient-to-r from-cyan-400 to-blue-400' :
                'bg-gradient-to-r from-purple-500 to-pink-500'
              }`}>
                {product.tag}
              </div>
              
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-slate-900/80 z-0"></div>
              
              <motion.div 
                animate={{ scale: [1, 1.05, 1], opacity: [0.3, 0.5, 0.3] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="w-20 h-20 sm:w-32 sm:h-32 rounded-full bg-cyan-500/10 blur-[30px] sm:blur-[40px] absolute" 
              />
              <FiShoppingBag className="text-slate-600 opacity-50 group-hover:scale-110 group-hover:text-cyan-400/50 transition-all duration-500 z-10 drop-shadow-xl w-8 h-8 sm:w-12 sm:h-12" />
            </div>
            
            {/* 商品信息 */}
            <div className="p-3 sm:p-5 flex flex-col flex-grow bg-slate-900/40 relative">
              {/* 装饰线 */}
              <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
              
              <h3 className="text-xs sm:text-sm font-medium text-slate-200 line-clamp-2 h-8 sm:h-10 mb-2 sm:mb-4 group-hover:text-cyan-300 transition-colors leading-tight">{product.name}</h3>
              
              <div className="mt-auto">
                <div className="text-[10px] text-slate-500 mb-0.5 sm:mb-1">系统最优报价</div>
                <div className="flex items-center sm:items-end justify-between gap-1 sm:gap-0">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400 font-bold text-base sm:text-xl drop-shadow-[0_0_10px_rgba(52,211,153,0.3)] whitespace-nowrap">
                    {product.price}
                  </span>
                  <button className="glass-button px-2 sm:px-4 py-1 sm:py-1.5 text-[10px] sm:text-xs text-cyan-400 hover:text-slate-900 hover:bg-cyan-400 border-cyan-500/30">
                    比价
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Home;
