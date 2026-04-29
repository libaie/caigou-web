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
import { FiArrowLeft, FiFileText } from 'react-icons/fi';

const Terms = () => {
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
              <FiFileText size={20} className="sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl font-bold text-slate-800">用户协议</h1>
              <p className="text-slate-500 text-sm mt-1">请仔细阅读以下协议条款</p>
            </div>
          </div>

          <div className="space-y-6 sm:space-y-8 text-slate-600 leading-relaxed text-sm sm:text-base">
            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">1. 特别提示</h2>
              <p className="text-slate-600">在此特别提醒您（用户）在注册成为用户之前，请认真阅读本《用户协议》，确保您充分理解本协议中各条款。请您审慎阅读并选择接受或不接受本协议。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">2. 账号注册</h2>
              <p className="text-slate-600">用户注册是指用户登录本网站，并按要求填写相关信息并确认同意本服务协议的过程。您应当对提供的所有信息的真实性、准确性、完整性负责。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">3. 服务内容</h2>
              <p className="text-slate-600">本平台通过互联网依法为用户提供药品比价、采购建议等信息服务。用户通过本平台进行的操作均应当遵守法律法规及本协议规定。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">4. 法律责任</h2>
              <p className="text-slate-600">用户在使用本平台服务过程中，必须遵循国家相关法律法规，不得利用本平台从事违法违规活动。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">5. 知识产权</h2>
              <p className="text-slate-600">本平台的所有内容，包括但不限于文字、软件、声音、图片、录像、图表、标识等，均受知识产权法保护。未经授权，任何人不得复制、修改、传播或使用。</p>
            </section>

            <section>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-3 sm:mb-4 border-l-4 border-blue-500 pl-3 sm:pl-4">6. 协议修改</h2>
              <p className="text-slate-600">本平台有权根据需要修改本协议内容，修改后的协议将通过平台公告或其他适当方式通知用户。如用户继续使用本服务，即表示同意修改后的协议。</p>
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

export default Terms;