import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const BASE = '/tools/images-to-pdf';
const OUTPUTS = [
  { src: `${BASE}/sample-beach.jpg`, file: 'report_page_1.png', tx: '110px', ty: '-50px', delay: '0s' },
  { src: `${BASE}/sample-coffee.jpg`, file: 'report_page_2.png', tx: '110px', ty: '0px', delay: '0.2s' },
  { src: `${BASE}/sample-city.jpg`, file: 'report_page_3.png', tx: '110px', ty: '50px', delay: '0.4s' },
];

/**
 * Looping motion graphic for PDF → Images: a PDF sheet opens and its pages
 * fly out as named image files. Direction follows the reading direction
 * (outputs move toward the end side: right in English, left in Arabic).
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · افتح ملف PDF', '2 · كل صفحة تصبح صورة', '3 · اختر الدقة وحمّل']
    : ['1 · Open a PDF', '2 · Every page becomes an image', '3 · Pick a DPI and download'];

  return (
    <div className="p-hi" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="p-hi-stage">
        <div className="p-hi-sheet">
          <span className="p-hi-chip">report.pdf · 3</span>
          <span className="p-hi-line" style={{ width: '78%' }} />
          <span className="p-hi-line" style={{ width: '62%' }} />
          <span className="p-hi-line" style={{ width: '70%' }} />
          <span className="p-hi-line" style={{ width: '48%' }} />
        </div>

        <div className="p-hi-progress" aria-hidden="true"><span /></div>
        <span className="p-hi-dpi">
          <i>72</i><i>150</i><i>300</i>
        </span>

        {OUTPUTS.map(o => (
          <figure
            key={o.file}
            className="p-hi-out"
            style={{ ['--tx' as string]: o.tx, ['--ty' as string]: o.ty, animationDelay: o.delay }}
          >
            <img src={o.src} alt="" draggable={false} />
            <figcaption>{o.file}</figcaption>
          </figure>
        ))}
      </div>

      <div className="p-hi-captions">
        {captions.map((c, i) => (
          <span key={c} className={`p-hi-cap p-hi-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
