import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

/**
 * Looping motion graphic for PDF signing (6s loop): a page appears, a
 * signature is drawn with an animated stroke, a pen travels across the
 * signature line, and a "signed" badge appears. Follows the reading direction.
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · افتح ملف PDF', '2 · ارسم توقيعك أو اكتبه', '3 · ضعه وحمّل الملف الموقّع']
    : ['1 · Open a PDF', '2 · Draw or type your signature', '3 · Place it and download'];

  return (
    <div className="ps-hi" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="ps-hi-stage">
        <div className="ps-hi-sheet">
          <span className="ps-hi-chip">contract.pdf</span>
          <span className="ps-hi-line" style={{ width: '82%' }} />
          <span className="ps-hi-line" style={{ width: '64%' }} />
          <span className="ps-hi-line" style={{ width: '74%' }} />
          <div className="ps-hi-sign">
            <span className="ps-hi-sign-rule" />
            <svg className="ps-hi-scribble" viewBox="0 0 120 40" preserveAspectRatio="none">
              <path pathLength={100} d="M4 28 C 14 6, 22 6, 26 26 S 36 40, 44 20 C 50 8, 56 10, 58 24 S 70 34, 78 18 C 84 8, 92 8, 96 24 S 108 30, 116 14" />
            </svg>
            <span className="ps-hi-stamp">✓ {ar ? 'موقّع' : 'Signed'}</span>
          </div>
        </div>
        <div className="ps-hi-pen" />
      </div>
      <div className="ps-hi-captions">
        <span className="ps-hi-cap ps-hi-cap-1">{captions[0]}</span>
        <span className="ps-hi-cap ps-hi-cap-2">{captions[1]}</span>
        <span className="ps-hi-cap ps-hi-cap-3">{captions[2]}</span>
      </div>
    </div>
  );
}
