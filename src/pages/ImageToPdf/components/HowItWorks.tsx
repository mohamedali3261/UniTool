import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const BASE = '/tools/images-to-pdf';
const PHOTOS = [
  { src: `${BASE}/sample-beach.jpg`, file: 'beach.jpg', size: '76 KB', sx: '-170px', sy: '-40px', delay: '0s' },
  { src: `${BASE}/sample-coffee.jpg`, file: 'coffee.jpg', size: '75 KB', sx: '-130px', sy: '62px', delay: '0.25s' },
  { src: `${BASE}/sample-city.jpg`, file: 'city.jpg', size: '108 KB', sx: '-190px', sy: '12px', delay: '0.5s' },
];

/**
 * Looping motion graphic that explains the tool with real sample photos:
 * three photos (with real file names and sizes) fly into a page, the page
 * appears as a PDF, and a PDF badge pops. Tiles enter from the start side of
 * the reading direction (left in English, right in Arabic).
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · اختر صورك الحقيقية', '2 · تُجمَع في صفحات', '3 · ملف images-to-pdf.pdf جاهز']
    : ['1 · Pick your real photos', '2 · They flow into pages', '3 · images-to-pdf.pdf is ready'];

  return (
    <div className="ut-how" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="ut-how-stage">
        {PHOTOS.map((p, i) => (
          <figure
            key={p.file}
            className={`ut-tile ut-tile-${i}`}
            style={{ ['--sx' as string]: p.sx, ['--sy' as string]: p.sy, animationDelay: p.delay }}
          >
            <img src={p.src} alt="" draggable={false} />
            <figcaption>{p.file} · {p.size}</figcaption>
          </figure>
        ))}

        <div className="ut-page">
          <img className="ut-page-photo" src={`${BASE}/sample-beach.jpg`} alt="" draggable={false} />
          <span className="ut-page-line" style={{ width: '80%' }} />
          <span className="ut-page-line" style={{ width: '60%' }} />
          <span className="ut-page-line" style={{ width: '70%' }} />
        </div>

        <span className="ut-badge">PDF</span>
      </div>

      <div className="ut-how-captions">
        {captions.map((c, i) => (
          <span key={c} className={`ut-cap ut-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
