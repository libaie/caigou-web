import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FiX } from 'react-icons/fi';
import { useUser } from '../context/UserContext';

const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { profile } = useUser();

  if (!profile?.user?.chatbotUrl) return null;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 sm:absolute sm:inset-auto sm:bottom-24 sm:right-0 w-full h-full sm:w-[450px] sm:h-[70vh] sm:max-h-[700px] bg-slate-900/90 backdrop-blur-xl sm:rounded-[2.5rem] shadow-[0_30px_90px_-15px_rgba(0,0,0,0.4)] border-t sm:border border-slate-700/50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 sm:px-8 sm:py-5 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between backdrop-blur-md">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center overflow-hidden border border-white/10 shadow-inner">
                  <img 
                    src="https://api.dicebear.com/7.x/bottts-neutral/svg?seed=Felix&backgroundColor=b6e3f4" 
                    alt="AI Avatar"
                    className="w-8 h-8"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm sm:text-base">AI 采购专家</h3>
                  <div className="flex items-center">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full mr-2 animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
                    <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest">Connected</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 rounded-2xl bg-slate-800 text-slate-400 hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center transition-all border border-slate-700 hover:border-red-500/30"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Iframe Content */}
            <div className="flex-1 bg-transparent relative">
              <iframe
                src={profile?.user?.chatbotUrl}
                className="w-full h-full border-none relative z-10"
                title="AI Assistant"
                allow="microphone; camera"
                sandbox="allow-scripts allow-same-origin allow-forms"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ scale: 1.05, rotate: 5, y: -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="group relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center outline-none"
          >
            {/* 3D 深度光晕底层 */}
            <div className="absolute inset-0 bg-blue-500/30 rounded-full blur-2xl group-hover:bg-blue-400/50 transition-all duration-500 animate-pulse-slow" />
            
            {/* 机器人主体容器 */}
            <div className="relative w-14 h-14 sm:w-18 sm:h-18 bg-gradient-to-br from-blue-400 via-blue-500 to-indigo-600 rounded-full sm:rounded-[2.2rem] shadow-[0_25px_50px_-12px_rgba(59,130,246,0.7),_inset_0_-4px_8px_rgba(0,0,0,0.2),_inset_0_4px_8px_rgba(255,255,255,0.3)] flex items-center justify-center overflow-hidden border-2 border-white/30 backdrop-blur-sm">
              <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
              <img 
                src="/images/image_daf2882b.png"
                alt="Robot"
                className="w-full h-full relative z-10 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-500 ease-out drop-shadow-lg rounded-full object-cover"
              />
              <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 w-3 h-3 sm:w-4 sm:h-4 bg-green-400 border-2 border-white rounded-full z-20 shadow-[0_0_10px_rgba(74,222,128,0.8)]" />
            </div>

            {/* 悬浮提示框 (移动端隐藏) */}
            <div className="hidden sm:block absolute -top-14 right-0 bg-slate-800/90 backdrop-blur-md text-white text-[11px] font-bold px-4 py-2 rounded-2xl opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 whitespace-nowrap shadow-2xl border border-slate-700/50">
              有问题问我吧 ✨
              <div className="absolute -bottom-1 right-8 w-2 h-2 bg-slate-800 rotate-45 border-r border-b border-slate-700/50" />
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIAssistant;
