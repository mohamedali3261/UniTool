import './bg-showcase.css';

interface Props {
  lang: 'ar' | 'en';
  /** Compact is used inside the tool's empty state; full is used on the home page. */
  variant?: 'full' | 'compact';
}

const ORIGINAL = '/tools/background-remover/showcase-original.jpg';
const CUTOUT = '/tools/background-remover/showcase-cutout.png';

/**
 * Looping motion graphic for background removal (9s loop). A real photo is
 * scanned, the background dissolves, the subject stays, and the backdrop cycles
 * through checkerboard, white and brand colours before a download pill appears.
 * Direction follows the reading direction.
 */
export function BgShowcase({ lang, variant = 'full' }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · اكتشاف الشخصية تلقائيًا', '2 · إزالة الخلفية بدقة', '3 · خلفية جديدة وتحميل فوري']
    : ['1 · Detect the subject automatically', '2 · Remove the background precisely', '3 · New background, download instantly'];

  return (
    <div className={`bgs bgs-${variant}`} dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="bgs-stage">
        <div className="bgs-backdrop" />
        <img className="bgs-original" src={ORIGINAL} alt="" draggable={false} />
        <img className="bgs-cutout" src={CUTOUT} alt="" draggable={false} />
        <span className="bgs-scan" />
        <span className="bgs-corner bgs-c-tl" />
        <span className="bgs-corner bgs-c-tr" />
        <span className="bgs-corner bgs-c-bl" />
        <span className="bgs-corner bgs-c-br" />
        <span className="bgs-pill">{ar ? 'تحميل PNG ↓' : 'Download PNG ↓'}</span>
      </div>
      <div className="bgs-captions">
        <span className="bgs-cap bgs-cap-1">{captions[0]}</span>
        <span className="bgs-cap bgs-cap-2">{captions[1]}</span>
        <span className="bgs-cap bgs-cap-3">{captions[2]}</span>
      </div>
    </div>
  );
}
