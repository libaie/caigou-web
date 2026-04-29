/**
 * 修改说明：
 * 1. 将深色主题改为浅色主题
 * 2. 优化字体颜色，确保清晰可读
 * 3. 调整卡片样式，使用白色背景
 * 4. 修改标题和正文样式
 * 5. 调整按钮和链接颜色
 */

import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiShield } from 'react-icons/fi';

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <button 
          onClick={() => navigate(-1)} 
          className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-6 sm:mb-8 transition-colors text-sm sm:text-base outline-none"
        >
          <FiArrowLeft className="mr-2" /> 返回上一页
        </button>

        <div className="bg-white p-6 sm:p-10 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center mb-6 sm:mb-8">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-50 flex items-center justify-center mr-3 sm:mr-4 border border-blue-200 text-blue-600">
              <FiShield size={20} className="sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl font-bold text-slate-800">隐私政策</h1>
              <p className="text-slate-500 text-sm mt-1">我们重视并保护您的个人隐私</p>
            </div>
          </div>

          <div className="space-y-6 sm:space-y-8 text-slate-600 leading-relaxed text-sm sm:text-base">
            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">1. 信息收集</h2>
              <p className="text-slate-600">在您使用本平台服务的过程中，我们可能会收集您的姓名、电话号码、电子邮件等个人信息。我们将仅在您明确同意且为了提供服务的目的下收集这些信息。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">2. 信息使用</h2>
              <p className="text-slate-600">我们会将收集的信息用于：身份核验、提供更精准的采购比价建议、发送必要的消息通知以及进行数据统计分析以优化服务。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">3. 信息保护</h2>
              <p className="text-slate-600">我们采用业内通行的加密技术和安全防护措施保护您的个人信息，防止信息遭到未经授权的访问、泄露、篡改或毁损。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">4. 您的权利</h2>
              <p className="text-slate-600">您可以随时通过本平台个人中心查询、更正或注销您的个人信息。我们将配合您的操作并确保您的个人意愿得到尊重。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">5. Cookie 使用</h2>
              <p className="text-slate-600">我们使用 Cookie 和类似技术来提供个性化服务、记住您的偏好设置以及分析网站使用情况。您可以通过浏览器设置管理 Cookie 偏好。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">6. 政策更新</h2>
              <p className="text-slate-600">我们可能会不时更新本隐私政策。更新后的政策将在本页面发布，并在重大变更时通过平台通知或电子邮件方式告知您。</p>
            </section>
          </div>
          
          <div className="mt-10 pt-6 border-t border-slate-200 text-center text-sm text-slate-500">
            最后更新日期：2026年3月28日
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Privacy;