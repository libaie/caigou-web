import React from 'react';

const StyleTest: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8 bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
          HelpBuy Clone 样式测试
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 玻璃拟态卡片 */}
          <div className="glass-panel p-6">
            <h2 className="text-xl font-bold text-cyan-400 mb-4">玻璃拟态效果</h2>
            <p className="text-slate-300 mb-4">
              这是一个测试卡片，展示玻璃拟态效果。背景模糊，边框半透明，具有现代感。
            </p>
            <button className="glass-button px-4 py-2 text-cyan-400 border-cyan-400/30">
              玻璃按钮
            </button>
          </div>
          
          {/* 渐变卡片 */}
          <div className="bg-gradient-to-br from-cyan-500/20 to-purple-500/20 p-6 rounded-2xl border border-white/10">
            <h2 className="text-xl font-bold text-purple-400 mb-4">渐变效果</h2>
            <p className="text-slate-300 mb-4">
              这是一个测试卡片，展示渐变效果。从青色到紫色的渐变，营造科技感。
            </p>
            <button className="bg-gradient-to-r from-cyan-500 to-purple-500 px-4 py-2 rounded-lg text-white font-semibold">
              渐变按钮
            </button>
          </div>
          
          {/* 状态指示器 */}
          <div className="glass-panel p-6">
            <h2 className="text-xl font-bold text-emerald-400 mb-4">状态指示器</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
                <span className="text-emerald-400">在线状态</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]"></div>
                <span className="text-yellow-400">警告状态</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
                <span className="text-red-400">错误状态</span>
              </div>
            </div>
          </div>
          
          {/* 动画效果 */}
          <div className="glass-panel p-6">
            <h2 className="text-xl font-bold text-pink-400 mb-4">动画效果</h2>
            <div className="space-y-4">
              <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 animate-pulse"></div>
              </div>
              <div className="flex gap-2">
                <div className="w-4 h-4 rounded-full bg-cyan-400 animate-bounce"></div>
                <div className="w-4 h-4 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-4 h-4 rounded-full bg-pink-400 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-8 text-center">
          <p className="text-slate-400">
            如果以上样式正常显示，说明 Tailwind CSS 配置正确。
          </p>
        </div>
      </div>
    </div>
  );
};

export default StyleTest;
