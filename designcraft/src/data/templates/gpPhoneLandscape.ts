import type { DesignTemplate } from './types';

export const gpPhoneLandscape: DesignTemplate = {
  id: 'gp-phone-landscape',
  cat: 'gp-phone',
  nameAr: 'لقطة هاتف — أفقي 16:9',
  nameEn: 'Phone Screenshot — Landscape 16:9',
  descAr: 'قالب أفقي 1920×1080 قابل للتحرير لمتجر Google Play',
  descEn: 'Editable 1920×1080 landscape phone screenshot for Google Play',
  isNew: true,
  exactSize: true,
  bg: '#0B1020',
  bg2: '#18233F',
  baseW: 1920,
  baseH: 1080,
  objects: [
    { type: 'circle', x: 0.12, y: 0.14, size: 0.58, fill: '#6366F1', opacity: 0.16 },
    { type: 'circle', x: 0.91, y: 0.84, size: 0.72, fill: '#22D3EE', opacity: 0.12 },
    { type: 'text', x: 0.27, y: 0.28, w: 0.4, text: 'تجربة تطبيقك\nعلى شاشة أكبر', fontFamily: 'Cairo', size: 0.07, fill: '#FFFFFF', fontWeight: 900 },
    { type: 'text', x: 0.27, y: 0.48, w: 0.38, text: 'أبرز أهم المزايا في لقطة واحدة واضحة', fontFamily: 'Tajawal', size: 0.027, fill: '#A5B4FC' },
    { type: 'rect', x: 0.29, y: 0.68, w: 0.33, h: 0.19, rx: 0.028, fill: '#22D3EE', fill2: '#6366F1', shadow: { color: 'rgba(34,211,238,0.3)', blur: 0.035 } },
    { type: 'text', x: 0.29, y: 0.68, text: 'اكتشف المزيد', fontFamily: 'Cairo', size: 0.032, fill: '#07111F', fontWeight: 900 },
    { type: 'rect', x: 0.76, y: 0.51, w: 0.37, h: 0.67, rx: 0.035, fill: '#101A31', stroke: '#334155', strokeWidth: 2 },
    { type: 'text', x: 0.76, y: 0.24, text: 'لوحة التحكم', fontFamily: 'Cairo', size: 0.032, fill: '#F8FAFC', fontWeight: 800 },
    { type: 'rect', x: 0.76, y: 0.39, w: 0.29, h: 0.15, rx: 0.02, fill: '#1D2A49' },
    { type: 'text', x: 0.76, y: 0.36, text: 'ملخص اليوم', fontFamily: 'Tajawal', size: 0.021, fill: '#CBD5E1' },
    { type: 'text', x: 0.76, y: 0.415, text: '12,480 ج.م', fontFamily: 'Cairo', size: 0.041, fill: '#FFFFFF', fontWeight: 900 },
    { type: 'rect', x: 0.68, y: 0.68, w: 0.12, h: 0.15, rx: 0.018, fill: '#6366F1', opacity: 0.88 },
    { type: 'rect', x: 0.82, y: 0.64, w: 0.12, h: 0.23, rx: 0.018, fill: '#22D3EE', opacity: 0.88 },
    { type: 'rect', x: 0.96, y: 0.58, w: 0.12, h: 0.29, rx: 0.018, fill: '#34D399', opacity: 0.88 },
    { type: 'text', x: 0.76, y: 0.94, text: 'متابعة · أداء · نتائج', fontFamily: 'Tajawal', size: 0.022, fill: '#94A3B8' }
  ]
};
