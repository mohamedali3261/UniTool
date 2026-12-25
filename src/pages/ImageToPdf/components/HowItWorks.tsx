import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

/**
 * Looping motion graphic that explains the tool: images fly into a page,
 * the page appears, and a PDF badge pops. Tiles enter from the start side
 * of the reading direction (left in English, right in Arabic).
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · اختر صورك', '2 · تُجمَع في صفحات', '3 · ملف PDF واحد جاهز']
    : ['1 · Choose your images', '2 · They flow into pages', '3 · One PDF, ready to share'];

  return (
    <div className="ut-how" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="ut-how-stage">
        <span className="ut-tile ut-tile-a" style={{ ['--sx' as string]: '-170px', ['--sy' as string]: '-40px', animationDelay: '0s' }} />
        <span className="ut-tile ut-tile-b" style={{ ['--sx' as string]: '-130px', ['--sy' as string]: '60px', animationDelay: '0.25s' }} />
        <span className="ut-tile ut-tile-c" style={{ ['--sx' as string]: '-190px', ['--sy' as string]: '10px', animationDelay: '0.5s' }} />

        <div className="ut-page">
          <span className="ut-page-line" style={{ width: '62%' }} />
          <span className="ut-page-line" style={{ width: '80%' }} />
          <span className="ut-page-line" style={{ width: '46%' }} />
          <span className="ut-page-thumb" />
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
