import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const BASE = '/tools/images-to-pdf';
/* Real sample photos with real file names and sizes. --r is the stacked tilt. */
const PHOTOS = [
  { src: `${BASE}/sample-beach.jpg`, file: 'beach.jpg', size: '76 KB', sx: '-150px', sy: '-34px', r: '-6deg', delay: '0s' },
  { src: `${BASE}/sample-coffee.jpg`, file: 'coffee.jpg', size: '75 KB', sx: '-150px', sy: '4px', r: '2deg', delay: '0.18s' },
  { src: `${BASE}/sample-city.jpg`, file: 'city.jpg', size: '108 KB', sx: '-150px', sy: '42px', r: '7deg', delay: '0.36s' },
];

/**
 * Looping motion graphic for Images → PDF (6s loop):
 * 1) three real photos slide in from the start side,
 * 2) they stack onto a page,
 * 3) the page becomes a PDF file card with a download button.
 * Direction follows the reading direction (--dir 1 LTR, -1 RTL).
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · اختر صورك', '2 · تُرتّب في صفحة واحدة', '3 · ملف PDF جاهز للتحميل']
    : ['1 · Pick your photos', '2 · Stacked onto a page', '3 · Your PDF is ready'];

  return (
    <div className="ut-how" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="ut-how-stage">
        {PHOTOS.map((p, i) => (
          <figure
            key={p.file}
            className={`ut-tile ut-tile-${i}`}
            style={{ ['--sx' as string]: p.sx, ['--sy' as string]: p.sy, ['--r' as string]: p.r, animationDelay: p.delay }}
          >
            <img src={p.src} alt="" draggable={false} />
            <figcaption>{p.file} · {p.size}</figcaption>
          </figure>
        ))}

        <div className="ut-page">
          <img className="ut-page-photo" src={`${BASE}/sample-coffee.jpg`} alt="" draggable={false} />
          <span className="ut-page-line" style={{ width: '82%' }} />
          <span className="ut-page-line" style={{ width: '58%' }} />
        </div>

        <div className="ut-file">
          <span className="ut-file-icon">PDF</span>
          <span className="ut-file-meta">
            <strong>images-to-pdf.pdf</strong>
            <small>{ar ? '3 صفحات · A4 · 260 KB' : '3 pages · A4 · 260 KB'}</small>
          </span>
          <span className="ut-file-btn">{ar ? 'تحميل' : 'Download'}</span>
        </div>
      </div>

      <div className="ut-how-captions">
        {captions.map((c, i) => (
          <span key={c} className={`ut-cap ut-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
