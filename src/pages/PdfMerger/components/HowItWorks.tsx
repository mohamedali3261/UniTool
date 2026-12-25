import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const BASE = '/tools/images-to-pdf';
const FILES = [
  { src: `${BASE}/sample-beach.jpg`, name: 'part-1.pdf', sx: '-150px', sy: '-30px', r: '-5deg', delay: '0s' },
  { src: `${BASE}/sample-coffee.jpg`, name: 'part-2.pdf', sx: '-150px', sy: '8px', r: '2deg', delay: '0.15s' },
  { src: `${BASE}/sample-city.jpg`, name: 'part-3.pdf', sx: '-150px', sy: '44px', r: '6deg', delay: '0.3s' },
];

/**
 * Looping motion graphic for the PDF merger (6s loop):
 * three files slide in from the start side, stack together, and become one
 * merged PDF with a page-count badge. Direction follows the reading direction.
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · أضف الملفات', '2 · رتّبها واختر الصفحات', '3 · ملف واحد جاهز']
    : ['1 · Add your files', '2 · Order them and pick pages', '3 · One merged file'];

  return (
    <div className="pm-how" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="pm-stage">
        {FILES.map((f, i) => (
          <figure
            key={f.name}
            className={`pm-file pm-file-${i}`}
            style={{ ['--sx' as string]: f.sx, ['--sy' as string]: f.sy, ['--r' as string]: f.r, animationDelay: f.delay }}
          >
            <img src={f.src} alt="" draggable={false} />
            <figcaption>{f.name}</figcaption>
          </figure>
        ))}

        <div className="pm-merged">
          <span className="pm-merged-chip">PDF</span>
          <img src={`${BASE}/sample-coffee.jpg`} alt="" draggable={false} />
          <span className="pm-merged-name">merged.pdf</span>
          <span className="pm-merged-pages">{ar ? '6 صفحات' : '6 pages'}</span>
        </div>
      </div>

      <div className="pm-captions">
        {captions.map((c, i) => (
          <span key={c} className={`pm-cap pm-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
