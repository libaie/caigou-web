/**
 * 修改说明：
 * 1. 将深色主题改为浅色主题
 * 2. 优化字体颜色，确保清晰可读
 * 3. 调整表单样式，使用浅色背景
 * 4. 修改按钮样式，使用蓝色主色调
 * 5. 调整卡片布局和装饰元素
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiPhone, FiLock, FiShield, FiUser, FiShare2, FiCheckCircle } from 'react-icons/fi';
import { apiRegister, apiSendVerifyCode } from '../api';
import { useCountdown } from '../hooks/useCountdown';
import { toast } from '../components/Toast';

const PHONE_REGEX = /^1[3-9]\d{9}$/;
const CODE_REGEX = /^\d{4,6}$/;
const PWD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,16}$/;

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [codeLoading, setCodeLoading] = useState(false);
  const { countdown, start: startCountdown, isActive: isCounting } = useCountdown();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickName, setNickName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const ref = params.get('ref');
    if (ref) {
      setInviteCode(ref);
    }
  }, [location]);

  const handleSendCode = async () => {
    if (codeLoading || isCounting) return; // 防抖
    if (!PHONE_REGEX.test(phone)) {
      setErrorMsg('请输入正确的11位手机号');
      return;
    }
    setErrorMsg('');
    setCodeLoading(true);
    try {
      const response = await apiSendVerifyCode({ phone });
      if (response.code === 200) {
        toast.success('验证码已发送');
        startCountdown(60);
      } else {
        toast.error(response.msg || '验证码发送失败');
      }
    } catch (err: any) {
      toast.error(err.message || '验证码发送失败');
    } finally {
      setCodeLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PHONE_REGEX.test(phone)) {
      setErrorMsg('请输入正确的11位手机号');
      return;
    }
    if (!CODE_REGEX.test(code)) {
      setErrorMsg('请输入4-6位有效验证码');
      return;
    }
    if (!nickName) {
        setErrorMsg('昵称不能为空');
        return;
    }
    if (!PWD_REGEX.test(password)) {
      setErrorMsg('密码必须包含字母和数字，且长度为6-16位');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('两次输入的密码不一致');
      return;
    }
    
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await apiRegister({ phone, code, password, nickName, referrerCode: inviteCode });
      if (response.code === 200) {
        toast.success('注册成功，正在跳转登录...');
        setTimeout(() => navigate('/login'), 1500);
      } else {
        toast.error(response.msg || '注册失败');
      }
    } catch (err: any) {
      toast.error(err.message || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-4xl w-full flex flex-col md:flex-row-reverse bg-white rounded-xl overflow-hidden shadow-lg border border-slate-200"
      >
        {/* 左侧装饰区域 */}
        <div className="md:w-5/12 bg-gradient-to-br from-blue-50 to-slate-50 p-8 sm:p-10 flex flex-col justify-between border-b md:border-b-0 md:border-l border-slate-200">
          <div className="text-center md:text-left">
            <motion.h1 
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-2xl sm:text-3xl font-bold tracking-tight mb-3 sm:mb-4 text-slate-800"
            >
              加入采购助手
            </motion.h1>
            <p className="text-slate-600 text-base sm:text-lg">开启智能高效的药品采购之旅</p>
          </div>
          
          <div className="mt-8 sm:mt-12 space-y-4 sm:space-y-6">
            <motion.div whileHover={{ x: 5 }} className="flex items-start group">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center mr-3 sm:mr-4 mt-1 text-blue-600 transition-all">
                <FiShield size={20} />
              </div>
              <div className="text-left">
                <h3 className="text-sm sm:text-base font-bold text-slate-800 group-hover:text-blue-600 transition-colors">多平台比价</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 sm:mt-1 leading-relaxed">一键搜索多家平台价格，采购更省钱。</p>
              </div>
            </motion.div>
            <motion.div whileHover={{ x: 5 }} className="flex items-start group">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center mr-3 sm:mr-4 mt-1 text-blue-600 transition-all">
                <FiUser size={20} />
              </div>
              <div className="text-left">
                <h3 className="text-sm sm:text-base font-bold text-slate-800 group-hover:text-blue-600 transition-colors">快捷账号管理</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 sm:mt-1 leading-relaxed">统一管理采购账号，无缝切换平台。</p>
              </div>
            </motion.div>
            <motion.div whileHover={{ x: 5 }} className="flex items-start group">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center mr-3 sm:mr-4 mt-1 text-blue-600 transition-all">
                <FiCheckCircle size={20} />
              </div>
              <div className="text-left">
                <h3 className="text-sm sm:text-base font-bold text-slate-800 group-hover:text-blue-600 transition-colors">安全可靠</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 sm:mt-1 leading-relaxed">数据加密传输，保障您的信息安全。</p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* 右侧表单区域 */}
        <div className="md:w-7/12 p-8 sm:p-10 bg-white">
          <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">欢迎注册</h2>
            <Link to="/login" className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 transition-all font-medium">已有账号？去登录</Link>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">
            {/* 昵称 */}
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiUser className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input 
                  type="text" 
                  value={nickName}
                  onChange={e => setNickName(e.target.value)}
                  placeholder="请输入昵称" 
                  className="pl-11 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>

            {/* 手机号 */}
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiPhone className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="请输入手机号" 
                  maxLength={11}
                  className="pl-11 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>

            {/* 验证码 */}
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="relative flex-1 group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiShield className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input 
                  type="text" 
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="短信验证码" 
                  maxLength={6}
                  className="pl-11 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
              <button 
                type="button" 
                onClick={handleSendCode}
                disabled={codeLoading || isCounting}
                className={`px-4 sm:px-6 py-3 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  codeLoading || isCounting 
                    ? 'text-slate-400 bg-slate-100 cursor-not-allowed border border-slate-200'
                    : 'text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:border-blue-300'
                }`}
              >
                {codeLoading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg> 
                    发送中
                  </span>
                ) : countdown > 0 ? (
                  `${countdown}s 后重新获取`
                ) : '获取验证码'}
              </button>
            </div>

            {/* 密码 */}
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiLock className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="请设置登录密码（6-16位字母和数字）" 
                  maxLength={16}
                  className="pl-11 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>
            
            {/* 确认密码 */}
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiLock className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="请确认登录密码" 
                  maxLength={16}
                  className="pl-11 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>

            {/* 推荐码 */}
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiShare2 className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input 
                  type="text" 
                  value={inviteCode}
                  onChange={e => setInviteCode(e.target.value)}
                  placeholder="推荐码（选填）" 
                  className="pl-11 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>
            </div>

            {/* 错误提示 */}
            {errorMsg && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg border border-red-200">
                {errorMsg}
              </motion.div>
            )}

            {/* 协议勾选 */}
            <div className="flex items-center">
              <label className="flex items-center group cursor-pointer">
                <div className="relative flex items-center justify-center">
                  <input type="checkbox" className="peer sr-only" required defaultChecked />
                  <div className="w-5 h-5 border-2 border-slate-300 rounded bg-transparent peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all"></div>
                  <svg className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" viewBox="0 0 14 10" fill="none">
                    <path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span className="ml-3 text-xs sm:text-sm text-slate-600 group-hover:text-slate-700 transition-colors">
                  我已阅读并同意 <Link to="/terms" className="text-blue-600 hover:text-blue-700 hover:underline">《用户协议》</Link>
                </span>
              </label>
            </div>

            {/* 注册按钮 */}
            <button 
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-3 px-4 rounded-lg text-sm font-bold text-white transition-all duration-200 ${
                loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-md'
              }`}
            >
              {loading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg> 
                  提交中...
                </span>
              ) : '注册'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;