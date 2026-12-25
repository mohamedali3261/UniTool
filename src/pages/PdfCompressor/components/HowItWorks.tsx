import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const PAGE = '/tools/pdf-to-word/doc-page.jpg';

/**
 * Looping motion graphic for the PDF compressor (6s loop):
 * a real report page arrives, its size drops from 4.7 MB to 1.2 MB,
 * and a savings badge appears. Direction follows the reading direction.
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · أضف ملفات PDF', '2 · نضغط كل صفحة', '3 · وفّر حتى 74%']
    : ['1 · Add your PDFs', '2 · Each page is compressed', '3 · Save up to 74%'];

  return (
    <div className="pc-how" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="pc-stage">
        <figure className="pc-card">
          <img src={PAGE} alt="" draggable={false} />
          <span className="pc-chip">PDF</span>
          <span dir="ltr" className="pc-size pc-size-before">4.7 MB</span>
          <span dir="ltr" className="pc-size pc-size-after">1.2 MB</span>
          <span dir="ltr" className="pc-badge">-74%</span>
        </figure>
        <div className="pc-bars">
          <span className="pc-bar pc-bar-before" />
          <span className="pc-bar pc-bar-after" />
        </div>
      </div>
      <div className="pc-captions">
        {captions.map((c, i) => (
          <span key={c} className={`pc-cap pc-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
