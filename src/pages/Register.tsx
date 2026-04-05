import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiPhone, FiLock, FiShield, FiUser, FiShare2 } from 'react-icons/fi';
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
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      
      {/* 沉浸式注册页背景装饰 */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[30%] right-[10%] w-[400px] h-[400px] bg-blue-600/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-[10%] left-[20%] w-[300px] h-[300px] bg-emerald-500/20 rounded-full blur-[80px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/50 via-slate-950/80 to-slate-950" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="glass-panel max-w-4xl w-full rounded-2xl overflow-hidden flex flex-col md:flex-row-reverse relative z-10 border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)]"
      >
        <div className="md:w-5/12 bg-white/5 p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden border-b md:border-b-0 md:border-l border-white/10">
          <div className="absolute inset-0 bg-gradient-to-bl from-blue-500/10 to-emerald-600/10 z-0" />
          
          <div className="relative z-10 text-center md:text-left">
            <motion.h1 
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-2xl sm:text-3xl font-bold tracking-tight mb-3 sm:mb-4 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.4)]"
            >
              加入采购助手
            </motion.h1>
            <p className="text-slate-300 text-base sm:text-lg font-light">开启智能高效的药品采购之旅</p>
          </div>
          
          <div className="relative z-10 mt-8 sm:mt-12 space-y-4 sm:space-y-8">
            <motion.div whileHover={{ x: 5 }} className="flex items-start group">
              <div className="glass-button p-2.5 sm:p-3 rounded-xl mr-3 sm:mr-4 mt-1 text-emerald-400 transition-all"><FiShield size={20} className="sm:w-6 sm:h-6" /></div>
              <div className="text-left">
                <h3 className="text-sm sm:text-base font-bold text-slate-100 group-hover:text-emerald-400 transition-colors">多平台比价</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5 sm:mt-1 leading-relaxed">一键搜索多家平台价格，采购更省钱。</p>
              </div>
            </motion.div>
            <motion.div whileHover={{ x: 5 }} className="flex items-start group">
              <div className="glass-button p-2.5 sm:p-3 rounded-xl mr-3 sm:mr-4 mt-1 text-blue-400 transition-all"><FiUser size={20} className="sm:w-6 sm:h-6" /></div>
              <div className="text-left">
                <h3 className="text-sm sm:text-base font-bold text-slate-100 group-hover:text-blue-400 transition-colors">快捷账号管理</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5 sm:mt-1 leading-relaxed">统一管理采购账号，无缝切换平台。</p>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="md:w-7/12 p-8 sm:p-12 bg-slate-900/50 backdrop-blur-sm">
          <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100">欢迎注册</h2>
            <Link to="/login" className="text-xs sm:text-sm text-blue-400 hover:text-blue-300 transition-all font-medium">已有账号？去登录</Link>
          </div>

          <form onSubmit={handleRegister} className="space-y-6">
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><FiUser className="text-slate-400 group-focus-within:text-blue-400 transition-colors" /></div>
                <input 
                  type="text" 
                  value={nickName}
                  onChange={e => setNickName(e.target.value)}
                  placeholder="请输入昵称" 
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 focus:bg-slate-800 transition-all shadow-inner"
                  required
                />
              </div>
            </div>

            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><FiPhone className="text-slate-400 group-focus-within:text-blue-400 transition-colors" /></div>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="请输入手机号" 
                  maxLength={11}
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 focus:bg-slate-800 transition-all shadow-inner"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="relative flex-1 group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><FiShield className="text-slate-400 group-focus-within:text-blue-400 transition-colors" /></div>
                <input 
                  type="text" 
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="短信验证码" 
                  maxLength={6}
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 focus:bg-slate-800 transition-all shadow-inner"
                  required
                />
              </div>
              <button 
                type="button" 
                onClick={handleSendCode}
                disabled={codeLoading || isCounting}
                className={`px-4 sm:px-6 py-3.5 glass-button border-blue-500/30 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  codeLoading || isCounting 
                    ? 'text-slate-500 bg-slate-800 cursor-not-allowed border-transparent shadow-none'
                    : 'text-blue-400 hover:bg-blue-500/10 hover:border-blue-400'
                }`}
              >
                {codeLoading ? (
                  <span className="flex items-center"><svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> 发送中</span>
                ) : countdown > 0 ? (
                  `${countdown}s 后重新获取`
                ) : '获取验证码'}
              </button>
            </div>

            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><FiLock className="text-slate-400 group-focus-within:text-blue-400 transition-colors" /></div>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="请设置登录密码（6-16位字母和数字）" 
                  maxLength={16}
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 focus:bg-slate-800 transition-all shadow-inner"
                  required
                />
              </div>
            </div>
            
            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><FiLock className="text-slate-400 group-focus-within:text-blue-400 transition-colors" /></div>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="请确认登录密码" 
                  maxLength={16}
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 focus:bg-slate-800 transition-all shadow-inner"
                  required
                />
              </div>
            </div>

            <div>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><FiShare2 className="text-slate-400 group-focus-within:text-blue-400 transition-colors" /></div>
                <input 
                  type="text" 
                  value={inviteCode}
                  onChange={e => setInviteCode(e.target.value)}
                  placeholder="推荐码（选填）" 
                  className="pl-11 w-full px-4 py-3.5 bg-slate-800/50 border border-white/10 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 focus:bg-slate-800 transition-all shadow-inner"
                />
              </div>
            </div>

            {errorMsg && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-400 text-sm mt-2 bg-red-500/10 px-3 py-2 rounded-lg border border-red-500/20">
                {errorMsg}
              </motion.div>
            )}

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center group cursor-pointer">
                <div className="relative flex items-center justify-center">
                  <input type="checkbox" className="peer sr-only" required defaultChecked />
                  <div className="w-5 h-5 border-2 border-slate-500 rounded bg-transparent peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all"></div>
                  <svg className="absolute w-3.5 h-3.5 text-slate-900 opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" viewBox="0 0 14 10" fill="none"><path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <span className="ml-3 text-xs sm:text-sm text-slate-400 group-hover:text-slate-300 transition-colors">我已阅读并同意 <Link to="/terms" className="text-blue-400 hover:text-blue-300 hover:underline">《用户协议》</Link></span>
              </label>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-4 px-4 rounded-xl text-sm font-bold text-slate-900 transition-all duration-300 shadow-lg ${
                loading ? 'bg-blue-600/50 cursor-not-allowed text-slate-400' : 'bg-gradient-to-r from-blue-400 to-emerald-400 hover:from-blue-300 hover:to-emerald-300 hover:shadow-[0_0_20px_rgba(52,211,153,0.4)] hover:-translate-y-0.5'
              }`}
            >
              {loading ? (
                <span className="flex items-center text-slate-200">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-slate-200" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> 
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
