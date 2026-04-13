import React, { useMemo } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import Header from './components/Header';
import AIAssistant from './components/AIAssistant';
import { ToastContainer } from './components/Toast';
import Home from './pages/Home';
import GroupBuy from './pages/GroupBuy';
import Records from './pages/Records';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import OrderPay from './pages/OrderPay';
import { OrdersPanel } from './pages/Orders';
import { useAuth } from './hooks/useAuth';
import { usePendingOrders } from './hooks/usePendingOrders';

const OrdersPage = () => {
  const navigate = useNavigate();
  const { orders: pendingOrders } = usePendingOrders();
  return <OrdersPanel navigate={navigate} pendingOrders={pendingOrders} />;
};

const RequireAuth = ({ children }: { children: React.ReactElement }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
};

const RequireUnauth = ({ children }: { children: React.ReactElement }) => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const App = () => {
  const { isAuthenticated } = useAuth();

  const isDesktop = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(min-width: 769px)').matches;
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans relative">
      {/* 氛围光晕背景 - 桌面端带动画，移动端静态 */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <motion.div 
          animate={isDesktop ? { scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] } : {}} 
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-[-10%] w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-cyan-600/20 sm:bg-cyan-600/30 rounded-full blur-[80px] sm:blur-[120px]" 
        />
        <motion.div 
          animate={isDesktop ? { scale: [1, 1.5, 1], x: [0, 100, 0], y: [0, -50, 0] } : {}} 
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-[-10%] right-[-10%] w-[350px] sm:w-[600px] h-[350px] sm:h-[600px] bg-purple-600/20 sm:bg-purple-600/30 rounded-full blur-[100px] sm:blur-[150px]" 
        />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
          <Routes>
            <Route path="/login" element={<RequireUnauth><Login /></RequireUnauth>} />
            <Route path="/register" element={<RequireUnauth><Register /></RequireUnauth>} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/order-pay" element={<RequireAuth><OrderPay /></RequireAuth>} />
            <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />

            <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
            <Route path="/group-buy" element={<RequireAuth><GroupBuy /></RequireAuth>} />
            <Route path="/records" element={<RequireAuth><Records /></RequireAuth>} />
            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {isAuthenticated && <AIAssistant />}
        <ToastContainer />
      </div>
    </div>
  );
};

export default App;
