import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiShield } from 'react-icons/fi';

const Privacy = () => {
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

        <div className="glass-panel p-5 sm:p-12 relative overflow-hidden border-cyan-500/20 shadow-3d-glow-cyan">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="flex items-center mb-6 sm:mb-8">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-cyan-500/10 flex items-center justify-center mr-3 sm:mr-4 border border-cyan-500/20 text-cyan-400">
              <FiShield size={20} className="sm:w-6 sm:h-6" />
            </div>
            <h1 className="text-xl sm:text-3xl font-bold text-slate-100">隐私政策</h1>
          </div>

          <div className="prose prose-invert max-w-none space-y-4 sm:space-y-6 text-slate-400 font-light leading-relaxed text-xs sm:text-base">
            <section>
              <h2 className="text-base sm:text-xl font-bold text-slate-200 mb-2 sm:mb-4 border-l-4 border-cyan-500 pl-3 sm:pl-4">1. 信息收集</h2>
              <p>在您使用本平台服务的过程中，我们可能会收集您的姓名、电话号码、电子邮件等个人信息。我们将仅在您明确同意且为了提供服务的目的下收集这些信息。</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-slate-200 mb-4 border-l-4 border-cyan-500 pl-4">2. 信息使用</h2>
              <p>我们会将收集的信息用于：身份核验、提供更精准的采购比价建议、发送必要的消息通知以及进行数据统计分析以优化服务。</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-slate-200 mb-4 border-l-4 border-cyan-500 pl-4">3. 信息保护</h2>
              <p>我们采用业内通行的加密技术和安全防护措施保护您的个人信息，防止信息遭到未经授权的访问、泄露、篡改或毁损。</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-slate-200 mb-4 border-l-4 border-cyan-500 pl-4">4. 您的权利</h2>
              <p>您可以随时通过本平台个人中心查询、更正或注销您的个人信息。我们将配合您的操作并确保您的个人意愿得到尊重。</p>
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

export default Privacy;
