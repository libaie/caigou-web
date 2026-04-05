import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiFileText } from 'react-icons/fi';

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <button 
          onClick={() => navigate(-1)} 
          className="inline-flex items-center text-cyan-400 hover:text-cyan-300 mb-6 sm:mb-8 transition-colors text-sm sm:text-base outline-none"
        >
          <FiArrowLeft className="mr-2" /> 返回上一页
        </button>

        <div className="glass-panel p-5 sm:p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="flex items-center mb-6 sm:mb-8">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-cyan-500/10 flex items-center justify-center mr-3 sm:mr-4 border border-cyan-500/20 text-cyan-400">
              <FiFileText size={20} className="sm:w-6 sm:h-6" />
            </div>
            <h1 className="text-xl sm:text-3xl font-bold text-slate-100">用户协议</h1>
          </div>

          <div className="prose prose-invert max-w-none space-y-4 sm:space-y-6 text-slate-400 font-light leading-relaxed text-xs sm:text-base">
            <section>
              <h2 className="text-base sm:text-xl font-bold text-slate-200 mb-2 sm:mb-4 border-l-4 border-cyan-500 pl-3 sm:pl-4">1. 特别提示</h2>
              <p>在此特别提醒您（用户）在注册成为用户之前，请认真阅读本《用户协议》，确保您充分理解本协议中各条款。请您审慎阅读并选择接受或不接受本协议。</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-slate-200 mb-4 border-l-4 border-cyan-500 pl-4">2. 账号注册</h2>
              <p>用户注册是指用户登录本网站，并按要求填写相关信息并确认同意本服务协议的过程。您应当对提供的所有信息的真实性、准确性、完整性负责。</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-slate-200 mb-4 border-l-4 border-cyan-500 pl-4">3. 服务内容</h2>
              <p>本平台通过互联网依法为用户提供药品比价、采购建议等信息服务。用户通过本平台进行的操作均应当遵守法律法规及本协议规定。</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-slate-200 mb-4 border-l-4 border-cyan-500 pl-4">4. 法律责任</h2>
              <p>用户在使用本平台服务过程中，必须遵循国家相关法律法规，不得利用本平台从事违法违规活动。</p>
            </section>
          </div>
          
          <div className="mt-12 pt-8 border-t border-white/10 text-center text-sm text-slate-500">
            最后更新日期：2026年3月28日
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Terms;
