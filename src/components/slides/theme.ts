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
    ambientGlow: 'rgba(16, 185, 129, 0.24)',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    isEditorial: true,
    baseBg: '#060a0d',
    lightSpots: [
      'radial-gradient(ellipse 76% 52% at 14% 8%, rgba(16, 200, 138, 0.44) 0%, rgba(12, 148, 108, 0.22) 28%, rgba(8, 72, 58, 0.08) 54%, transparent 76%)',
      'radial-gradient(ellipse 74% 48% at 90% 90%, rgba(20, 188, 166, 0.38) 0%, rgba(14, 118, 138, 0.19) 30%, rgba(7, 52, 66, 0.07) 55%, transparent 76%)',
      'radial-gradient(ellipse 52% 36% at 78% 22%, rgba(56, 189, 248, 0.14) 0%, transparent 70%)',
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
    ambientGlow: 'rgba(0, 187, 249, 0.28)',
    accent: '#00BBF9',
    accentSoft: 'rgba(0, 187, 249, 0.18)',
    isEditorial: true,
    baseBg: '#060912',
    lightSpots: [
      'radial-gradient(ellipse 80% 54% at 12% 10%, rgba(0, 187, 249, 0.48) 0%, rgba(14, 145, 210, 0.24) 28%, rgba(10, 62, 108, 0.09) 54%, transparent 76%)',
      'radial-gradient(ellipse 78% 54% at 92% 84%, rgba(168, 85, 247, 0.44) 0%, rgba(122, 58, 218, 0.21) 30%, rgba(44, 22, 90, 0.08) 54%, transparent 76%)',
      'radial-gradient(ellipse 52% 38% at 86% 36%, rgba(236, 72, 153, 0.16) 0%, transparent 70%)',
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
    gradient: '#06070c',
    ambientGlow: 'rgba(124, 58, 237, 0.24)',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    isEditorial: true,
    baseBg: '#06070c',
    lightSpots: [
      'radial-gradient(ellipse 62% 42% at 78% 14%, rgba(124, 58, 237, 0.36) 0%, rgba(99, 102, 241, 0.18) 32%, rgba(45, 32, 98, 0.06) 56%, transparent 76%)',
      'radial-gradient(ellipse 56% 36% at 16% 50%, rgba(20, 210, 168, 0.34) 0%, rgba(14, 138, 132, 0.16) 34%, transparent 72%)',
      'radial-gradient(ellipse 54% 36% at 88% 54%, rgba(244, 63, 94, 0.30) 0%, rgba(200, 62, 132, 0.14) 34%, transparent 72%)',
      'radial-gradient(ellipse 72% 30% at 24% 96%, rgba(56, 189, 248, 0.20) 0%, rgba(79, 70, 229, 0.08) 40%, transparent 72%)',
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
    gradient: '#090707',
    ambientGlow: 'rgba(217, 162, 38, 0.28)',
    accent: '#D4B26A',
    accentSoft: 'rgba(212, 178, 106, 0.16)',
    isEditorial: true,
    baseBg: '#090707',
    lightSpots: [
      'radial-gradient(ellipse 88% 60% at 90% 10%, rgba(224, 168, 42, 0.56) 0%, rgba(168, 114, 24, 0.28) 30%, rgba(82, 52, 14, 0.11) 56%, transparent 78%)',
      'radial-gradient(ellipse 88% 60% at 12% 92%, rgba(186, 40, 70, 0.54) 0%, rgba(124, 26, 48, 0.27) 30%, rgba(62, 14, 26, 0.10) 56%, transparent 78%)',
      'radial-gradient(ellipse 52% 40% at 54% 52%, rgba(180, 96, 56, 0.13) 0%, transparent 72%)',
    ],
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
