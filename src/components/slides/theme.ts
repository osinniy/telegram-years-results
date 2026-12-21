import type { SlideId } from '../../types/stats';

export interface SlideTheme {
  id: SlideId;
  label: string;
  gradient: string;
  ambientGlow: string;
  accent: string;
  accentSoft: string;
}

export const SLIDE_THEMES: Record<SlideId, SlideTheme> = {
  total: {
    id: 'total',
    label: 'Масштаб',
    gradient:
      'radial-gradient(110% 80% at 15% 5%, rgba(0, 229, 163, 0.55) 0%, rgba(16, 185, 129, 0.12) 45%, transparent 72%), radial-gradient(95% 75% at 88% 92%, rgba(56, 189, 248, 0.45) 0%, transparent 65%), linear-gradient(160deg, #071915 0%, #070b10 55%, #06131c 100%)',
    ambientGlow: 'rgba(0, 229, 163, 0.28)',
    accent: '#00E5A3',
    accentSoft: 'rgba(0, 229, 163, 0.16)',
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
    gradient:
      'radial-gradient(95% 70% at 12% 16%, rgba(0, 187, 249, 0.52) 0%, rgba(14, 165, 233, 0.12) 48%, transparent 74%), radial-gradient(90% 70% at 90% 80%, rgba(192, 132, 252, 0.38) 0%, transparent 68%), linear-gradient(155deg, #041524 0%, #060912 56%, #130820 100%)',
    ambientGlow: 'rgba(0, 187, 249, 0.28)',
    accent: '#00BBF9',
    accentSoft: 'rgba(0, 187, 249, 0.18)',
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
    gradient:
      'radial-gradient(100% 72% at 50% 8%, rgba(20, 184, 166, 0.56) 0%, rgba(13, 148, 136, 0.14) 48%, transparent 76%), radial-gradient(95% 65% at 20% 92%, rgba(0, 229, 163, 0.35) 0%, transparent 66%), linear-gradient(168deg, #041b1a 0%, #060b0b 58%, #041a13 100%)',
    ambientGlow: 'rgba(20, 184, 166, 0.28)',
    accent: '#2DD4BF',
    accentSoft: 'rgba(45, 212, 191, 0.18)',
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
