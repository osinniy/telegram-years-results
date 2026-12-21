import type { SlideId } from '../../types/stats';

export interface SlideTheme {
  id: SlideId;
  label: string;
  gradient: string;
  ambientGlow: string;
  accent: string;
  accentSoft: string;
  isEditorial?: boolean;
  baseBg?: string;
  lightSpots?: string[];
}

export const SLIDE_THEMES: Record<SlideId, SlideTheme> = {
  total: {
    id: 'total',
    label: 'Масштаб',
    gradient: '#060a0d',
    ambientGlow: 'rgba(16, 185, 129, 0.16)',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.14)',
    isEditorial: true,
    baseBg: '#060a0d',
    lightSpots: [
      'radial-gradient(ellipse 72% 48% at 16% 10%, rgba(16, 185, 129, 0.30) 0%, rgba(12, 134, 98, 0.15) 28%, rgba(8, 68, 56, 0.06) 52%, transparent 74%)',
      'radial-gradient(ellipse 68% 44% at 90% 90%, rgba(20, 184, 154, 0.26) 0%, rgba(12, 98, 108, 0.13) 30%, rgba(7, 46, 58, 0.05) 54%, transparent 74%)',
    ],
  },
  top: {
    id: 'top',
    label: 'Лидеры',
    gradient:
      'radial-gradient(100% 70% at 85% 8%, rgba(255, 77, 109, 0.58) 0%, rgba(244, 63, 94, 0.12) 48%, transparent 75%), radial-gradient(90% 65% at 10% 95%, rgba(255, 145, 0, 0.42) 0%, transparent 68%), linear-gradient(165deg, #1b070e 0%, #0b060a 54%, #1a0b05 100%)',
    ambientGlow: 'rgba(255, 77, 109, 0.30)',
    accent: '#FF4D6D',
    accentSoft: 'rgba(255, 77, 109, 0.18)',
  },
  calendar: {
    id: 'calendar',
    label: 'Календарь',
    gradient:
      'radial-gradient(95% 70% at 18% 12%, rgba(192, 255, 56, 0.42) 0%, rgba(132, 204, 22, 0.08) 46%, transparent 74%), radial-gradient(90% 70% at 92% 85%, rgba(250, 204, 21, 0.34) 0%, transparent 65%), linear-gradient(170deg, #101706 0%, #080a06 58%, #151205 100%)',
    ambientGlow: 'rgba(192, 255, 56, 0.24)',
    accent: '#C0FF38',
    accentSoft: 'rgba(192, 255, 56, 0.16)',
  },
  hours: {
    id: 'hours',
    label: 'Ритм',
    gradient:
      'radial-gradient(100% 75% at 50% 6%, rgba(139, 92, 246, 0.56) 0%, rgba(99, 102, 241, 0.15) 48%, transparent 76%), radial-gradient(85% 60% at 85% 92%, rgba(255, 183, 3, 0.36) 0%, transparent 66%), linear-gradient(165deg, #120926 0%, #080612 58%, #1c1005 100%)',
    ambientGlow: 'rgba(139, 92, 246, 0.32)',
    accent: '#A78BFA',
    accentSoft: 'rgba(167, 139, 250, 0.18)',
  },
  words: {
    id: 'words',
    label: 'Слова',
    gradient: '#060912',
    ambientGlow: 'rgba(0, 187, 249, 0.20)',
    accent: '#00BBF9',
    accentSoft: 'rgba(0, 187, 249, 0.16)',
    isEditorial: true,
    baseBg: '#060912',
    lightSpots: [
      'radial-gradient(ellipse 76% 52% at 14% 12%, rgba(0, 187, 249, 0.38) 0%, rgba(14, 145, 210, 0.19) 28%, rgba(10, 62, 108, 0.07) 52%, transparent 74%)',
      'radial-gradient(ellipse 74% 52% at 92% 84%, rgba(154, 88, 242, 0.34) 0%, rgba(110, 56, 194, 0.16) 30%, rgba(42, 22, 86, 0.06) 54%, transparent 74%)',
    ],
  },
  media: {
    id: 'media',
    label: 'Эмодзи',
    gradient:
      'radial-gradient(100% 70% at 82% 14%, rgba(244, 114, 182, 0.56) 0%, rgba(236, 72, 153, 0.12) 48%, transparent 75%), radial-gradient(85% 65% at 14% 88%, rgba(251, 191, 36, 0.38) 0%, transparent 66%), linear-gradient(165deg, #1f0719 0%, #0b060d 55%, #1d1304 100%)',
    ambientGlow: 'rgba(244, 114, 182, 0.30)',
    accent: '#F472B6',
    accentSoft: 'rgba(244, 114, 182, 0.18)',
  },
  voice: {
    id: 'voice',
    label: 'Голос',
    gradient: '#06070B',
    ambientGlow: 'rgba(99, 102, 241, 0.16)',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.12)',
    isEditorial: true,
    baseBg: '#06070B',
    lightSpots: [
      'radial-gradient(ellipse 64% 42% at 86% 12%, rgba(99, 102, 241, 0.24) 0%, rgba(139, 92, 246, 0.12) 28%, rgba(45, 32, 98, 0.05) 52%, transparent 74%)',
      'radial-gradient(ellipse 76% 32% at 50% 48%, rgba(56, 189, 248, 0.10) 0%, rgba(124, 58, 237, 0.07) 34%, transparent 70%)',
    ],
  },
  replies: {
    id: 'replies',
    label: 'Связи',
    gradient:
      'radial-gradient(105% 75% at 20% 10%, rgba(255, 123, 0, 0.52) 0%, rgba(234, 88, 12, 0.14) 48%, transparent 75%), radial-gradient(90% 65% at 88% 88%, rgba(255, 77, 109, 0.40) 0%, transparent 65%), linear-gradient(165deg, #210e03 0%, #0d0705 56%, #1d060e 100%)',
    ambientGlow: 'rgba(255, 123, 0, 0.28)',
    accent: '#FF922B',
    accentSoft: 'rgba(255, 146, 43, 0.18)',
  },
  reviver: {
    id: 'reviver',
    label: 'Тишина',
    gradient:
      'radial-gradient(110% 55% at 50% 0%, rgba(192, 255, 56, 0.40) 0%, rgba(34, 197, 94, 0.08) 45%, transparent 72%), radial-gradient(110% 55% at 50% 100%, rgba(100, 116, 139, 0.42) 0%, rgba(30, 41, 59, 0.2) 50%, transparent 78%), linear-gradient(180deg, #0d1605 0%, #090b0f 48%, #0e1520 100%)',
    ambientGlow: 'rgba(192, 255, 56, 0.20)',
    accent: '#C0FF38',
    accentSoft: 'rgba(192, 255, 56, 0.16)',
  },
  awards: {
    id: 'awards',
    label: 'Звания',
    gradient:
      'radial-gradient(100% 70% at 80% 10%, rgba(250, 204, 21, 0.50) 0%, rgba(217, 119, 6, 0.12) 48%, transparent 74%), radial-gradient(95% 70% at 15% 92%, rgba(244, 63, 94, 0.36) 0%, transparent 68%), linear-gradient(162deg, #1d1404 0%, #0b0806 56%, #1a070d 100%)',
    ambientGlow: 'rgba(250, 204, 21, 0.26)',
    accent: '#FFD166',
    accentSoft: 'rgba(255, 209, 102, 0.18)',
  },
  summary: {
    id: 'summary',
    label: 'Итог',
    gradient:
      'radial-gradient(85% 58% at 14% 8%, rgba(255, 77, 109, 0.55) 0%, transparent 68%), radial-gradient(85% 55% at 88% 18%, rgba(0, 187, 249, 0.45) 0%, transparent 66%), radial-gradient(95% 65% at 50% 96%, rgba(192, 255, 56, 0.40) 0%, transparent 68%), linear-gradient(165deg, #120919 0%, #07070d 52%, #081512 100%)',
    ambientGlow: 'rgba(255, 77, 109, 0.30)',
    accent: '#FFFFFF',
    accentSoft: 'rgba(255, 255, 255, 0.14)',
  },
};
