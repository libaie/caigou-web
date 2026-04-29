/**
 * 修改说明：
 * 1. 将深色主题的会员等级颜色改为浅色主题
 * 2. 调整背景颜色，使用浅色背景
 * 3. 修改文字颜色，使用深色文字
 * 4. 调整边框颜色，使用更明显的边框
 * 5. 修改阴影效果，使用更柔和的阴影
 * 6. 保持原有的业务逻辑和功能不变
 */

/** 
 * 会员等级颜色体系（浅色主题）
 * dictValue: '1' = 银卡, '2' = 金卡, '3' = 钻石卡
 */

export interface LevelColor {
  text: string;
  bg: string;
  border: string;
  glow: string;
  gradient: string;
  shadow: string;
  /** 炫酷动画 */
  animate: string;
}

export const LEVEL_COLORS: Record<number, LevelColor> = {
  1: {
    text: 'text-slate-700',
    bg: 'bg-slate-100',
    border: 'border-slate-300',
    glow: 'shadow-sm',
    gradient: 'from-slate-200 to-slate-300',
    shadow: 'shadow-sm',
    animate: 'animate-shimmer-silver',
  },
  2: {
    text: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    glow: 'shadow-sm',
    gradient: 'from-amber-100 to-orange-100',
    shadow: 'shadow-sm',
    animate: 'animate-shimmer-gold',
  },
  3: {
    text: 'text-cyan-700',
    bg: 'bg-cyan-50',
    border: 'border-cyan-200',
    glow: 'shadow-sm',
    gradient: 'from-cyan-100 to-blue-100',
    shadow: 'shadow-sm',
    animate: 'animate-shimmer-diamond',
  },
};

export const DEFAULT_LEVEL_COLOR: LevelColor = {
  text: 'text-slate-600',
  bg: 'bg-slate-50',
  border: 'border-slate-200',
  glow: 'shadow-sm',
  gradient: 'from-slate-100 to-slate-200',
  shadow: 'shadow-sm',
  animate: '',
};

export function getLevelColor(level: number | undefined | null): LevelColor {
  if (level && LEVEL_COLORS[level]) return LEVEL_COLORS[level];
  return DEFAULT_LEVEL_COLOR;
}