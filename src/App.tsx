/**
 * 修改说明：
 * 1. 整体背景从深色 slate-950 改为浅色 slate-50
 * 2. 文字颜色从浅色改为深色 text-slate-700
 * 3. 移除动态光晕背景，改为简洁的纯色背景
 * 4. 调整主内容区域的内边距和间距
 * 5. 保持原有的业务逻辑和路由结构不变
 */

import React from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 font-sans relative">
      {/* 简洁背景 - 纯色背景，移除动态光晕 */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-slate-50" />

      <div className="relative z-10 min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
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