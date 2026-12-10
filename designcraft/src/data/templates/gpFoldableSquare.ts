import type { DesignTemplate } from './types';

export const gpFoldableSquare: DesignTemplate = {
  id: 'gp-foldable-square',
  cat: 'gp-foldable',
  nameAr: 'قابل للطي — مفتوح 1:1',
  nameEn: 'Foldable — Unfolded 1:1',
  descAr: 'لقطة شاشة مربعة 1200×1200 للشاشة الداخلية المفتوحة',
  descEn: '1200×1200 square screenshot for the unfolded inner display',
  isNew: true,
  exactSize: true,
  bg: '#0B1020',
  bg2: '#1E1B4B',
  baseW: 1200,
  baseH: 1200,
  objects: [
    { type: 'circle', x: 0.14, y: 0.12, size: 0.58, fill: '#6366F1', opacity: 0.16 },
    { type: 'circle', x: 0.89, y: 0.88, size: 0.62, fill: '#22D3EE', opacity: 0.12 },
    { type: 'text', x: 0.5, y: 0.13, text: 'كل ما تحتاجه في شاشة واحدة', fontFamily: 'Cairo', size: 0.052, fill: '#FFFFFF', fontWeight: 900 },
    { type: 'text', x: 0.5, y: 0.19, text: 'رتّب محتواك واستمتع بمساحة عمل أوسع', fontFamily: 'Tajawal', size: 0.026, fill: '#A5B4FC' },
    { type: 'rect', x: 0.5, y: 0.57, w: 0.88, h: 0.62, rx: 0.035, fill: '#111C33', stroke: '#334155', strokeWidth: 2 },
    { type: 'rect', x: 0.5, y: 0.28, w: 0.88, h: 0.085, rx: 0.02, fill: '#1A2742' },
    { type: 'circle', x: 0.12, y: 0.28, size: 0.025, fill: '#22D3EE' },
    { type: 'text', x: 0.29, y: 0.28, text: 'الرئيسية', fontFamily: 'Tajawal', size: 0.022, fill: '#CBD5E1' },
    { type: 'text', x: 0.5, y: 0.28, text: 'المشاريع', fontFamily: 'Tajawal', size: 0.022, fill: '#CBD5E1' },
    { type: 'text', x: 0.71, y: 0.28, text: 'الإحصائيات', fontFamily: 'Tajawal', size: 0.022, fill: '#CBD5E1' },
    { type: 'rect', x: 0.27, y: 0.49, w: 0.34, h: 0.17, rx: 0.025, fill: '#202F50' },
    { type: 'rect', x: 0.65, y: 0.49, w: 0.34, h: 0.17, rx: 0.025, fill: '#202F50' },
    { type: 'rect', x: 0.27, y: 0.82, w: 0.34, h: 0.27, rx: 0.025, fill: '#17233B' },
    { type: 'rect', x: 0.65, y: 0.82, w: 0.34, h: 0.27, rx: 0.025, fill: '#17233B' },
    { type: 'text', x: 0.27, y: 0.47, text: 'مساحة مرنة', fontFamily: 'Cairo', size: 0.028, fill: '#FFFFFF', fontWeight: 800 },
    { type: 'text', x: 0.65, y: 0.47, text: 'كل التفاصيل', fontFamily: 'Cairo', size: 0.028, fill: '#FFFFFF', fontWeight: 800 },
    { type: 'text', x: 0.27, y: 0.83, text: 'أدواتك المفضلة في متناولك', fontFamily: 'Tajawal', size: 0.023, fill: '#94A3B8' },
    { type: 'text', x: 0.65, y: 0.83, text: 'تجربة واضحة على الشاشة المفتوحة', fontFamily: 'Tajawal', size: 0.023, fill: '#94A3B8' }
  ]
};
