import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const PHOTO = '/tools/images-to-pdf/sample-coffee.jpg';

/**
 * Looping motion graphic for the document scanner (6s loop): a skewed photo
 * of a page gets its corners detected, a scan line sweeps across, the page
 * straightens into a flat sheet, and a PDF chip flies out. Follows the
 * reading direction.
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · صوّر المستند أو ارفعه', '2 · كشف الحواف وتصحيح المنظور', '3 · صدّر PDF أو ZIP']
    : ['1 · Capture or upload a page', '2 · Detect edges and fix perspective', '3 · Export as PDF or ZIP'];

  return (
    <div className="sc-hi" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="sc-hi-stage">
        <div className="sc-hi-page">
          <img src={PHOTO} alt="" className="sc-hi-photo" />
          <span className="sc-hi-quad" />
          <span className="sc-hi-scan" />
        </div>
        <span className="sc-hi-pdf">PDF</span>
      </div>
      <div className="sc-hi-captions">
        <span className="sc-hi-cap sc-hi-cap-1">{captions[0]}</span>
        <span className="sc-hi-cap sc-hi-cap-2">{captions[1]}</span>
        <span className="sc-hi-cap sc-hi-cap-3">{captions[2]}</span>
      </div>
    </div>
  );
}
