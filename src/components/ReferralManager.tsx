import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { FiShare2, FiCopy, FiCheckCircle, FiUserPlus } from 'react-icons/fi';
import { useUser } from '../context/UserContext';
import { apiBindReferrer, apiGetMyInviteCode } from '../api';
import { toast } from './Toast';

export const ReferralManager: React.FC = () => {
  const { profile, updateProfile } = useUser();
  const profileRef = React.useRef(profile);
  profileRef.current = profile;

  const [copied, setCopied] = useState(false);
  const [bindCode, setBindCode] = useState('');
  const [bindLoading, setBindLoading] = useState(false);
  
  const [myInviteCode, setMyInviteCode] = useState<string>(profile?.user?.inviteCode || '');
  const [fetchingCode, setFetchingCode] = useState(false);

  useEffect(() => {
    if (!myInviteCode) {
      setFetchingCode(true);
      apiGetMyInviteCode().then(res => {
        if (res.code === 200 && res.data) {
          setMyInviteCode(res.data);
          const current = profileRef.current;
          if (current) {
            updateProfile({ ...current, user: { ...current.user, inviteCode: res.data } });
          }
        }
      }).catch(() => {
        console.error('获取邀请码失败');
      }).finally(() => setFetchingCode(false));
    }
  }, []);

  const link = myInviteCode ? `${window.location.origin}/register?ref=${myInviteCode}` : '';

  const handleCopy = () => {
    if (link) {
        navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBind = async () => {
    if (!bindCode.trim()) {
      toast.warning('请输入推荐人邀请码');
      return;
    }
    if (bindCode.trim() === myInviteCode) {
      toast.warning('不能绑定自己的邀请码');
      return;
    }
    setBindLoading(true);
    try {
      const res = await apiBindReferrer({ referrerCode: bindCode.trim() });
      if (res.code === 200) {
        toast.success('成功绑定推荐人');
        if (profile) {
          updateProfile({
            ...profile,
            user: { ...profile.user, referrerCode: bindCode.trim() }
          });
        }
      } else {
        toast.error(res.msg || '绑定失败');
      }
    } catch (e: any) {
      toast.error(e.message || '绑定失败');
    } finally {
      setBindLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-8 bg-slate-900/50 rounded-2xl border border-white/10 relative overflow-hidden shadow-2xl">
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-cyan-500/20 blur-[50px] rounded-full pointer-events-none"></div>
      
      <h2 className="text-xl sm:text-2xl font-bold text-slate-100 mb-6 flex items-center relative z-10">
        <FiShare2 className="mr-3 text-cyan-400" /> 分享推荐
      </h2>
      
      <div className="bg-slate-800/60 p-6 rounded-xl border border-white/5 mb-6 relative z-10">
        <p className="text-slate-300 mb-6 text-sm leading-relaxed max-w-2xl">
          分享您的专属推荐链接。邀请好友注册本平台，您和被邀请的好友都将获得额外的系统检索额度和订阅时长奖励。您的推荐码是系统自动绑定的。
        </p>

        {myInviteCode ? (
          <div className="space-y-6 max-w-xl">
            <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
              <span className="text-xs text-slate-500 mb-1 block">您的专属推荐码</span>
              <div className="text-3xl font-mono font-bold text-cyan-400 tracking-widest drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]">{myInviteCode}</div>
            </div>
            
            <div>
              <span className="text-xs text-slate-500 mb-2 block">推荐注册链接 (推荐直接分享此链接)</span>
              <div className="flex items-center">
                <code className="flex-1 bg-slate-900/80 px-4 py-3.5 rounded-l-xl text-sm text-slate-300 overflow-hidden text-ellipsis whitespace-nowrap border border-white/10 border-r-0">
                  {link}
                </code>
                <button 
                  onClick={handleCopy}
                  className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-slate-100 px-5 py-3.5 rounded-r-xl font-bold transition-all flex items-center border border-cyan-500 shadow-md whitespace-nowrap"
                >
                  {copied ? <FiCheckCircle size={20} className="mr-1" /> : <FiCopy size={20} className="mr-1" />}
                  {copied ? '已复制' : '复制链接'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-slate-500 text-sm italic">
            {fetchingCode ? '正在获取您的专属推荐码...' : '暂无推荐码数据'}
          </p>
        )}
      </div>

      <div className="bg-slate-800/60 p-6 rounded-xl border border-white/5 relative z-10">
        <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center">
          <FiUserPlus className="mr-2 text-blue-400" /> 绑定推荐人
        </h3>
        
        {profile?.user?.referrerCode ? (
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 flex items-center justify-between">
            <span className="text-sm text-slate-400">已绑定推荐人码</span>
            <span className="text-xl font-mono font-bold text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">
              {profile?.user?.referrerCode}
            </span>
          </div>
        ) : (
          <div>
            <p className="text-slate-400 text-sm mb-4">如果您在注册时忘记填写推荐码，可以在此补填绑定。绑定后不可修改。</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input 
                type="text" 
                value={bindCode}
                onChange={(e) => setBindCode(e.target.value)}
                placeholder="请输入推荐人邀请码"
                className="flex-1 bg-slate-900/80 px-4 py-3 rounded-xl text-sm text-slate-200 border border-white/10 focus:border-blue-500/50 focus:outline-none transition-colors shadow-inner"
              />
              <button 
                onClick={handleBind}
                disabled={bindLoading}
                className={`px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center min-w-[120px] ${
                  bindLoading 
                    ? 'bg-blue-600/50 cursor-not-allowed text-slate-300' 
                    : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white hover:shadow-[0_0_20px_rgba(59,130,246,0.4)]'
                }`}
              >
                {bindLoading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> 
                    绑定中
                  </span>
                ) : '立即绑定'}
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
