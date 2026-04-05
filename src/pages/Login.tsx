import { useState } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { FiPhone, FiLock, FiShield } from 'react-icons/fi';
import { apiLogin, apiSendVerifyCode } from '../api';
import { useUser } from '../context/UserContext';
import { useCountdown } from '../hooks/useCountdown';
import { useAuth } from '../hooks/useAuth';
import { toast } from '../components/Toast';

const PHONE_REGEX = /^1[3-9]\d{9}$/;
const CODE_REGEX = /^\d{4,6}$/;

const Login = () => {
  const [loginType, setLoginType] = useState('code');
  const [loading, setLoading] = useState(false);
  const [codeLoading, setCodeLoading] = useState(false);
  const { countdown, start: startCountdown, isActive: isCounting } = useCountdown();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();
  const { refreshProfile } = useUser();
  const { setToken: saveToken } = useAuth();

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PHONE_REGEX.test(phone)) {
      setErrorMsg('请输入正确的11位手机号');
      return;
    }
    if (loginType === 'password' && password.length < 6) {
      setErrorMsg('密码格式不正确');
      return;
    }
    if (loginType === 'code' && !CODE_REGEX.test(code)) {
      setErrorMsg('请输入4-6位有效验证码');
      return;
    }
    
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await apiLogin({ 
        phone, 
        loginType: loginType === 'password' ? 'password' : 'sms',
        password: loginType === 'password' ? password : null, 
        code: loginType === 'code' ? code : null 
      });
      if (response.code === 200) {
        saveToken(response.token);
        await refreshProfile();
        toast.success('登录成功');
        navigate('/'); 
      } else {
        toast.error(response.msg || '登录失败');
      }
    } catch (err: any) {
      toast.error(err.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] left-[10%] w-[300px] h-[300px] bg-cyan-500/20 rounded-full blur-[80px]" />
        <div className="absolute bottom-[20%] right-[10%] w-[400px] h-[400px] bg-purple-500/20 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/50 via-slate-950/80 to-slate-950" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="glass-panel max-w-4xl w-full rounded-2xl overflow-hidden flex flex-col md:flex-row relative z-10 border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)]"
      >
        <div className="md:w-5/12 bg-white/5 p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden border-b md:border-b-0 md:border-r border-white/10">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-purple-600/10 z-0" />
          <div className="relative z-10 text-center md:text-left">
            <motion.h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 sm:mb-4 text-gradient drop-shadow-[0_0_15px_rgba(0,240,255,0.5)]">采购助手</motion.h1>
            <motion.p className="text-slate-300 text-base sm:text-lg font-light leading-relaxed">让采购工作更高效，<br className="hidden sm:block"/><span className="text-cyan-400 font-medium">又快又省</span>。</motion.p>
          </div>
        </div>

        <div className="md:w-7/12 p-8 sm:p-12 bg-slate-900/50 backdrop-blur-sm">
          <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100">欢迎登录</h2>
            <Link to="/register" className="text-xs sm:text-sm text-cyan-400 hover:text-cyan-300 transition-all font-medium">没有账号？去注册</Link>
          </div>
          <div className="flex space-x-6 sm:space-x-8 mb-6 sm:mb-8 border-b border-white/10 relative">
            <button 
              className={`pb-3 text-sm font-medium transition-colors relative ${loginType === 'code' ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
              onClick={() => { setLoginType('code'); setErrorMsg(''); }}
            >
              验证码登录
              {loginType === 'code' && (
                <motion.div layoutId="loginTab" className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.8)]" />
              )}
            </button>
            <button 
              className={`pb-3 text-sm font-medium transition-colors relative ${loginType === 'password' ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'}`}
              onClick={() => { setLoginType('password'); setErrorMsg(''); }}
            >
              密码登录
              {loginType === 'password' && (
                <motion.div layoutId="loginTab" className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.8)]" />
              )}
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FiPhone className="text-slate-400 group-focus-within:text-cyan-400 transition-colors" />
                </div>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="请输入手机号" 
                  maxLength={11}
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:bg-slate-800 transition-all shadow-inner"
                  required
                />
              </div>
            </div>
            {loginType === 'code' ? (
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <div className="relative flex-1 group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <FiShield className="text-slate-400 group-focus-within:text-cyan-400 transition-colors" />
                  </div>
                  <input 
                    type="text" 
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="请输入验证码" 
                    maxLength={6}
                    className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:bg-slate-800 transition-all shadow-inner"
                    required
                  />
                </div>
                <button 
                  type="button" 
                  onClick={handleSendCode}
                  disabled={codeLoading || isCounting}
                  className={`px-4 sm:px-6 py-3.5 glass-button border-cyan-500/30 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    codeLoading || isCounting 
                      ? 'text-slate-500 bg-slate-800 cursor-not-allowed border-transparent shadow-none'
                      : 'text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400'
                  }`}
                >
                  {codeLoading ? '发送中' : countdown > 0 ? `${countdown}s 后重试` : '获取验证码'}
                </button>
              </div>
            ) : (
              <div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <FiLock className="text-slate-400 group-focus-within:text-cyan-400 transition-colors" />
                  </div>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码" 
                    maxLength={16}
                    className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:bg-slate-800 transition-all shadow-inner"
                    required
                  />
                </div>
              </div>
            )}
            {errorMsg && <div className="text-red-400 text-sm bg-red-500/10 px-3 py-2 rounded-lg border border-red-500/20">{errorMsg}</div>}
            <button 
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-4 px-4 rounded-xl text-sm font-bold text-white transition-all duration-300 shadow-lg ${
                loading ? 'bg-blue-600/50 cursor-not-allowed text-slate-300' : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.4)]'
              }`}
            >
              {loading ? '登录中...' : '立即登录'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
