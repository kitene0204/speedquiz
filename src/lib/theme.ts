import { ChapterConfig, CategoryThemeColor } from '../types';

export interface ThemeStyles {
  pageBg: string;
  tabActive: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  cardBorder: string;
  cardShadow: string;
  cardShadowSm: string;
  headerBg: string;
  headerBorder: string;
  surfaceBg: string;
  surfaceBorder: string;
  badgeBg: string;
  headingText: string;
  accentText: string;
  focusBorder: string;
  chipShadow: string;
  buttonActive: string;
  accentHex: string;
}

export const THEME_PALETTES: Record<CategoryThemeColor, ThemeStyles> = {
  amber: {
    pageBg: 'bg-[#BAE6FD]',
    tabActive: 'bg-amber-400 text-amber-950 shadow-[0_2px_0_0_#D97706]',
    pillBg: 'bg-amber-100',
    pillText: 'text-amber-900',
    pillBorder: 'border-amber-300',
    cardBorder: 'border-[#FEF08A]',
    cardShadow: 'shadow-[0_16px_0_0_#0EA5E9]',
    cardShadowSm: 'shadow-[0_12px_0_0_#0EA5E9]',
    headerBg: 'bg-[#FEF9C3]',
    headerBorder: 'border-[#FEF08A]',
    surfaceBg: 'bg-[#F0F9FF]',
    surfaceBorder: 'border-[#BAE6FD]',
    badgeBg: 'bg-[#FEF9C3] border-[#FEF08A] shadow-[0_4px_0_0_#FEF08A]',
    headingText: 'text-[#0369A1]',
    accentText: 'text-[#0EA5E9]',
    focusBorder: 'focus:border-[#0EA5E9]',
    chipShadow: 'shadow-[0_2px_0_0_#BAE6FD]',
    buttonActive: 'bg-amber-400 hover:bg-amber-500 shadow-[0_4px_0_0_#D97706] text-amber-950',
    accentHex: '#FEF08A',
  },
  sky: {
    pageBg: 'bg-[#E0F2FE]',
    tabActive: 'bg-sky-500 text-white shadow-[0_2px_0_0_#0284C7]',
    pillBg: 'bg-[#E0F2FE]',
    pillText: 'text-sky-800',
    pillBorder: 'border-sky-300',
    cardBorder: 'border-[#BAE6FD]',
    cardShadow: 'shadow-[0_16px_0_0_#0284C7]',
    cardShadowSm: 'shadow-[0_12px_0_0_#0284C7]',
    headerBg: 'bg-[#E0F2FE]',
    headerBorder: 'border-[#BAE6FD]',
    surfaceBg: 'bg-[#F0F9FF]',
    surfaceBorder: 'border-[#BAE6FD]',
    badgeBg: 'bg-[#E0F2FE] border-[#BAE6FD] shadow-[0_4px_0_0_#BAE6FD]',
    headingText: 'text-[#0369A1]',
    accentText: 'text-sky-600',
    focusBorder: 'focus:border-sky-500',
    chipShadow: 'shadow-[0_2px_0_0_#BAE6FD]',
    buttonActive: 'bg-sky-500 hover:bg-sky-600 shadow-[0_4px_0_0_#0284C7] text-white',
    accentHex: '#BAE6FD',
  },
  emerald: {
    pageBg: 'bg-[#EAF5EE]',
    tabActive: 'bg-[#2A8255] text-white shadow-[0_2px_0_0_#1B5D3A]',
    pillBg: 'bg-[#EBF6F0]',
    pillText: 'text-[#1E6D44]',
    pillBorder: 'border-[#8ED1A8]',
    cardBorder: 'border-[#8ED1A8]',
    cardShadow: 'shadow-[0_16px_0_0_#2A8255]',
    cardShadowSm: 'shadow-[0_12px_0_0_#2A8255]',
    headerBg: 'bg-[#F2FBF5]',
    headerBorder: 'border-[#B2DFCA]',
    surfaceBg: 'bg-[#F2FBF5]',
    surfaceBorder: 'border-[#B2DFCA]',
    badgeBg: 'bg-[#F2FBF5] border-[#B2DFCA] shadow-[0_4px_0_0_#B2DFCA]',
    headingText: 'text-[#14532D]',
    accentText: 'text-[#2A8255]',
    focusBorder: 'focus:border-[#2A8255]',
    chipShadow: 'shadow-[0_2px_0_0_#B2DFCA]',
    buttonActive: 'bg-[#2A8255] hover:bg-[#236F48] shadow-[0_4px_0_0_#1B5D3A] text-white',
    accentHex: '#8ED1A8',
  },
  orange: {
    pageBg: 'bg-[#FFEDD5]',
    tabActive: 'bg-orange-500 text-white shadow-[0_2px_0_0_#C2410C]',
    pillBg: 'bg-orange-100',
    pillText: 'text-orange-900',
    pillBorder: 'border-orange-300',
    cardBorder: 'border-[#FED7AA]',
    cardShadow: 'shadow-[0_16px_0_0_#EA580C]',
    cardShadowSm: 'shadow-[0_12px_0_0_#EA580C]',
    headerBg: 'bg-[#FFF7ED]',
    headerBorder: 'border-[#FED7AA]',
    surfaceBg: 'bg-[#FFF7ED]',
    surfaceBorder: 'border-[#FED7AA]',
    badgeBg: 'bg-[#FFEDD5] border-[#FDBA74] shadow-[0_4px_0_0_#FDBA74]',
    headingText: 'text-[#9A3412]',
    accentText: 'text-orange-600',
    focusBorder: 'focus:border-orange-500',
    chipShadow: 'shadow-[0_2px_0_0_#FED7AA]',
    buttonActive: 'bg-orange-500 hover:bg-orange-600 shadow-[0_4px_0_0_#C2410C] text-white',
    accentHex: '#FED7AA',
  },
  rose: {
    pageBg: 'bg-[#FFE4E6]',
    tabActive: 'bg-rose-500 text-white shadow-[0_2px_0_0_#BE123C]',
    pillBg: 'bg-rose-100',
    pillText: 'text-rose-900',
    pillBorder: 'border-rose-300',
    cardBorder: 'border-[#FECDD3]',
    cardShadow: 'shadow-[0_16px_0_0_#E11D48]',
    cardShadowSm: 'shadow-[0_12px_0_0_#E11D48]',
    headerBg: 'bg-[#FFF1F2]',
    headerBorder: 'border-[#FECDD3]',
    surfaceBg: 'bg-[#FFF1F2]',
    surfaceBorder: 'border-[#FECDD3]',
    badgeBg: 'bg-[#FFE4E6] border-[#FDA4AF] shadow-[0_4px_0_0_#FDA4AF]',
    headingText: 'text-[#881337]',
    accentText: 'text-rose-600',
    focusBorder: 'focus:border-rose-500',
    chipShadow: 'shadow-[0_2px_0_0_#FECDD3]',
    buttonActive: 'bg-rose-500 hover:bg-rose-600 shadow-[0_4px_0_0_#BE123C] text-white',
    accentHex: '#FECDD3',
  },
  indigo: {
    pageBg: 'bg-[#E0E7FF]',
    tabActive: 'bg-indigo-600 text-white shadow-[0_2px_0_0_#4338CA]',
    pillBg: 'bg-indigo-100',
    pillText: 'text-indigo-900',
    pillBorder: 'border-indigo-300',
    cardBorder: 'border-[#C7D2FE]',
    cardShadow: 'shadow-[0_16px_0_0_#4F46E5]',
    cardShadowSm: 'shadow-[0_12px_0_0_#4F46E5]',
    headerBg: 'bg-[#EEF2FF]',
    headerBorder: 'border-[#C7D2FE]',
    surfaceBg: 'bg-[#EEF2FF]',
    surfaceBorder: 'border-[#C7D2FE]',
    badgeBg: 'bg-[#EEF2FF] border-[#C7D2FE] shadow-[0_4px_0_0_#C7D2FE]',
    headingText: 'text-[#312E81]',
    accentText: 'text-indigo-600',
    focusBorder: 'focus:border-indigo-500',
    chipShadow: 'shadow-[0_2px_0_0_#C7D2FE]',
    buttonActive: 'bg-indigo-600 hover:bg-indigo-700 shadow-[0_4px_0_0_#4338CA] text-white',
    accentHex: '#C7D2FE',
  },
  purple: {
    pageBg: 'bg-[#F3E8FF]',
    tabActive: 'bg-purple-600 text-white shadow-[0_2px_0_0_#7E22CE]',
    pillBg: 'bg-purple-100',
    pillText: 'text-purple-900',
    pillBorder: 'border-purple-300',
    cardBorder: 'border-[#E9D5FF]',
    cardShadow: 'shadow-[0_16px_0_0_#9333EA]',
    cardShadowSm: 'shadow-[0_12px_0_0_#9333EA]',
    headerBg: 'bg-[#FAF5FF]',
    headerBorder: 'border-[#E9D5FF]',
    surfaceBg: 'bg-[#FAF5FF]',
    surfaceBorder: 'border-[#E9D5FF]',
    badgeBg: 'bg-[#F3E8FF] border-[#D8B4FE] shadow-[0_4px_0_0_#D8B4FE]',
    headingText: 'text-[#581C87]',
    accentText: 'text-purple-600',
    focusBorder: 'focus:border-purple-500',
    chipShadow: 'shadow-[0_2px_0_0_#E9D5FF]',
    buttonActive: 'bg-purple-600 hover:bg-purple-700 shadow-[0_4px_0_0_#7E22CE] text-white',
    accentHex: '#E9D5FF',
  },
  teal: {
    pageBg: 'bg-[#CCFBF1]',
    tabActive: 'bg-teal-600 text-white shadow-[0_2px_0_0_#0F766E]',
    pillBg: 'bg-teal-100',
    pillText: 'text-teal-900',
    pillBorder: 'border-teal-300',
    cardBorder: 'border-[#99F6E4]',
    cardShadow: 'shadow-[0_16px_0_0_#0D9488]',
    cardShadowSm: 'shadow-[0_12px_0_0_#0D9488]',
    headerBg: 'bg-[#F0FDFA]',
    headerBorder: 'border-[#99F6E4]',
    surfaceBg: 'bg-[#F0FDFA]',
    surfaceBorder: 'border-[#99F6E4]',
    badgeBg: 'bg-[#CCFBF1] border-[#5EEAD4] shadow-[0_4px_0_0_#5EEAD4]',
    headingText: 'text-[#134E4A]',
    accentText: 'text-teal-600',
    focusBorder: 'focus:border-teal-500',
    chipShadow: 'shadow-[0_2px_0_0_#99F6E4]',
    buttonActive: 'bg-teal-600 hover:bg-teal-700 shadow-[0_4px_0_0_#0F766E] text-white',
    accentHex: '#99F6E4',
  },
};

export function getChapterTheme(chapter?: ChapterConfig, seasonKey?: string): ThemeStyles {
  if (chapter?.themeColor && THEME_PALETTES[chapter.themeColor]) {
    return THEME_PALETTES[chapter.themeColor];
  }

  // Fallback by key
  if (seasonKey === 'winter') return THEME_PALETTES.sky;
  if (seasonKey === 'training') return THEME_PALETTES.emerald;
  if (seasonKey === 'weekend') return THEME_PALETTES.orange;
  if (seasonKey === 'holiday') return THEME_PALETTES.rose;
  if (seasonKey === 'trip') return THEME_PALETTES.indigo;
  if (seasonKey === 'intro') return THEME_PALETTES.purple;

  return THEME_PALETTES.amber;
}
