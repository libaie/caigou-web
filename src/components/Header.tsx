import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiUser, FiLogOut, FiSmartphone, FiMenu, FiX, FiCalendar, FiShoppingBag } from 'react-icons/fi';
import { motion, AnimatePresence } from 'motion/react';
import { useUser } from '../context/UserContext';
import { useAuth } from '../hooks/useAuth';
import { usePendingOrders } from '../hooks/usePendingOrders';
import { getLevelColor } from '../utils/levelColors';
import { maskPhone } from '../utils/maskPhone';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { profile } = useUser();
  const { clearToken } = useAuth();
  const { orders: pendingOrders } = usePendingOrders();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  if (path === '/login' || path === '/register' || path === '/terms' || path === '/privacy') {
    return null;
  }

  const memberLevel = profile?.user?.memberLevel ?? 0;
  const levelColor = getLevelColor(memberLevel);




  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    clearToken();
    navigate('/login', { replace: true });
  };

  const navLinks = [
    { path: '/', label: '首页' },
    { path: '/group-buy', label: '拼团' },
    { path: '/records', label: '记录' }
  ];

  return (
    <motion.header 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="glass-panel sticky top-4 z-50 mt-4 mx-4 sm:mx-6 lg:mx-8"
    >
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-4 sm:space-x-8">
          <Link to="/" className="text-lg sm:text-xl font-bold tracking-tight text-gradient flex items-center drop-shadow-[0_0_10px_rgba(0,240,255,0.8)]">
            采购助手 <span className="hidden xs:inline text-slate-400 font-normal text-xs sm:text-sm ml-2 drop-shadow-none">又快又省</span>
          </Link>
          
          <nav className="hidden md:flex space-x-1 lg:space-x-2">
            {navLinks.map((link) => {
              const isActive = path === link.path;
              return (
                <Link 
                  key={link.path}
                  to={link.path} 
                  className={`relative px-3 lg:px-4 py-2 text-sm font-medium transition-all duration-300 rounded-lg ${
                    isActive ? 'text-cyan-400 bg-white/5' : 'text-slate-400 hover:text-cyan-300 hover:bg-white/5'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.div 
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.8)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center space-x-4 lg:space-x-6 text-sm text-slate-300">
          <button className="hidden lg:flex items-center hover:text-cyan-400 transition-colors">
            <FiSmartphone className="mr-1" /> 下载APP
          </button>
          <div className="flex items-center space-x-3 border-l border-white/10 pl-4 lg:pl-6">
            <span className={`hidden sm:inline px-2.5 py-1 rounded-md text-[10px] lg:text-xs font-medium border backdrop-blur-md ${levelColor.bg} ${levelColor.text} ${levelColor.border} ${levelColor.glow} ${levelColor.animate} ${memberLevel > 0 ? '' : 'opacity-70'}`}>
              {profile?.memberLevelName || '加载中...'}
            </span>
            <div className="flex flex-col items-start leading-none">
              <span className="font-mono text-slate-200 text-[15px] mb-1">{maskPhone(profile?.user?.phone) || '---'}</span>
              {profile?.user?.memberExpireTime && (
                <span className="text-[11px] text-slate-500 flex items-center">
                  <FiCalendar className="mr-1" /> {profile?.user?.memberExpireTime} 到期
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2 lg:space-x-4">
            <Link to="/profile?tab=orders" className="relative p-2 rounded-lg hover:bg-white/10 hover:text-cyan-400 transition-colors flex items-center">
              <FiShoppingBag className="mr-1"/> <span className="hidden lg:inline">订单</span>
              {pendingOrders.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full text-[9px] font-bold text-slate-900 flex items-center justify-center shadow-[0_0_8px_rgba(245,158,11,0.6)]">
                  {pendingOrders.length}
                </span>
              )}
            </Link>
            <Link to="/profile" className="p-2 rounded-lg hover:bg-white/10 hover:text-cyan-400 transition-colors flex items-center">
              <FiUser className="mr-1"/> <span className="hidden lg:inline">个人</span>
            </Link>
            <div className="relative">
              <button onClick={handleLogout} className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors flex items-center border border-transparent hover:border-red-500/30">
                <FiLogOut className="mr-1"/> <span className="hidden lg:inline">退出</span>
              </button>
              <AnimatePresence>
                {showLogoutModal && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 400 }}
                    className="absolute top-full right-0 mt-2 w-48 glass-panel rounded-xl p-3 z-50"
                  >
                    <p className="text-xs text-slate-300 text-center mb-2.5">确认退出登录？</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowLogoutModal(false)}
                        className="flex-1 py-1.5 rounded-lg text-xs text-slate-400 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-slate-200 transition-all"
                      >
                        取消
                      </button>
                      <button
                        onClick={confirmLogout}
                        className="flex-1 py-1.5 rounded-lg text-xs text-white bg-gradient-to-r from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 shadow-[0_0_10px_rgba(239,68,68,0.3)] transition-all"
                      >
                        退出
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center space-x-2">
            <div className="flex flex-col items-end mr-2">
            <div className={`px-2.5 py-1 rounded-md text-[10px] font-medium border backdrop-blur-md ${levelColor.bg} ${levelColor.text} ${levelColor.border} ${levelColor.glow} ${levelColor.animate} ${memberLevel > 0 ? '' : 'opacity-70'}`}>
              {profile?.memberLevelName || '...'}
            </div>
            {profile?.user?.memberExpireTime && (
              <div className="text-[10px] text-slate-400 mt-0.5">{profile?.user?.memberExpireTime} 到期</div>
            )}
          </div>
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 rounded-xl bg-white/5 text-slate-300 hover:text-cyan-400 border border-white/10 transition-all"
          >
            {isMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
          {/* 点击遮罩关闭菜单 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={() => setIsMenuOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/10 bg-slate-900/95 backdrop-blur-xl overflow-hidden relative z-50"
          >
            <div className="px-6 py-8 flex flex-col space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {navLinks.map((link) => (
                  <Link 
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center justify-center p-4 rounded-2xl border ${
                      path === link.path 
                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' 
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link 
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center justify-center p-4 rounded-2xl border ${
                    path === '/profile' 
                      ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' 
                      : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  个人中心
                </Link>
                <Link 
                  to="/profile?tab=orders"
                  onClick={() => setIsMenuOpen(false)}
                  className="relative flex items-center justify-center p-4 rounded-2xl border bg-white/5 border-white/10 text-slate-400"
                >
                  我的订单
                  {pendingOrders.length > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 rounded-full text-[9px] font-bold text-slate-900 flex items-center justify-center">
                      {pendingOrders.length}
                    </span>
                  )}
                </Link>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-col space-y-4">
                <button className="w-full flex items-center justify-center py-4 rounded-2xl bg-white/5 text-slate-300 border border-white/10">
                  <FiSmartphone className="mr-2" /> 下载官方APP
                </button>
                <div className="relative">
                  <button 
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center py-4 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20"
                  >
                    <FiLogOut className="mr-2" /> 退出当前登录
                  </button>
                  <AnimatePresence>
                    {showLogoutModal && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.95 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 400 }}
                        className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 glass-panel rounded-xl p-4 z-50"
                      >
                        <p className="text-sm text-slate-300 text-center mb-3">确认退出登录？</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowLogoutModal(false)}
                            className="flex-1 py-1.5 rounded-lg text-xs text-slate-400 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-slate-200 transition-all"
                          >
                            取消
                          </button>
                          <button
                            onClick={confirmLogout}
                            className="flex-1 py-1.5 rounded-lg text-xs text-white bg-gradient-to-r from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 shadow-[0_0_10px_rgba(239,68,68,0.3)] transition-all"
                          >
                            退出
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Header;
