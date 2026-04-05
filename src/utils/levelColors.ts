/**
 * 会员等级颜色体系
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
    text: 'text-slate-300',
    bg: 'bg-slate-700/50',
    border: 'border-slate-400/40',
    glow: 'shadow-[0_0_8px_rgba(148,163,184,0.3)]',
    gradient: 'from-slate-400/80 to-slate-600/80',
    shadow: 'shadow-[0_0_12px_rgba(148,163,184,0.4)]',
    animate: 'animate-shimmer-silver',
  },
  2: {
    text: 'text-amber-400',
    bg: 'bg-amber-900/40',
    border: 'border-amber-500/40',
    glow: 'shadow-[0_0_8px_rgba(245,158,11,0.3)]',
    gradient: 'from-amber-400/80 to-orange-500/80',
    shadow: 'shadow-[0_0_12px_rgba(245,158,11,0.5)]',
    animate: 'animate-shimmer-gold',
  },
  3: {
    text: 'text-cyan-400',
    bg: 'bg-cyan-900/30',
    border: 'border-cyan-400/40',
    glow: 'shadow-[0_0_8px_rgba(0,240,255,0.3)]',
    gradient: 'from-cyan-400/80 to-blue-500/80',
    shadow: 'shadow-[0_0_12px_rgba(0,240,255,0.5)]',
    animate: 'animate-shimmer-diamond',
  },
};

export const DEFAULT_LEVEL_COLOR: LevelColor = {
  text: 'text-cyan-400',
  bg: 'bg-cyan-900/30',
  border: 'border-cyan-400/30',
  glow: 'shadow-[0_0_6px_rgba(0,240,255,0.2)]',
  gradient: 'from-cyan-400/60 to-blue-500/60',
  shadow: 'shadow-[0_0_8px_rgba(0,240,255,0.3)]',
  animate: '',
};

export function getLevelColor(level: number | undefined | null): LevelColor {
  if (level && LEVEL_COLORS[level]) return LEVEL_COLORS[level];
  return DEFAULT_LEVEL_COLOR;
}
