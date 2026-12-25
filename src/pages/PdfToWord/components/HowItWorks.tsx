import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

/**
 * Looping motion graphic for PDF → Word: a PDF sheet opens and its text
 * flows out into a Word document card and a plain-text file card.
 * Direction follows the reading direction (outputs move toward the end side).
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · افتح ملف PDF', '2 · النص يتحول إلى فقرات', '3 · حمّل ملف Word أو نص']
    : ['1 · Open a PDF', '2 · Text becomes real paragraphs', '3 · Download Word or text'];
  const docLines = ar ? [78, 92, 64, 84, 52] : [88, 74, 92, 60, 40];

  return (
    <div className="w-hi" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="w-hi-stage">
        <div className="w-hi-sheet">
          <span className="w-hi-chip">report.pdf · 2</span>
          <span className="w-hi-line" style={{ width: '78%' }} />
          <span className="w-hi-line" style={{ width: '62%' }} />
          <span className="w-hi-line" style={{ width: '70%' }} />
          <span className="w-hi-line" style={{ width: '48%' }} />
        </div>

        <figure className="w-hi-file w-hi-docx" style={{ ['--tx' as string]: '96px', ['--ty' as string]: '-44px', animationDelay: '0.2s' }}>
          <div className="w-hi-doc-head">
            <span className="w-hi-badge">W</span>
            <span className="w-hi-doc-title">{ar ? 'تقرير' : 'Report'}</span>
          </div>
          <div className="w-hi-doc-body">
            {docLines.map((w, i) => (
              <span key={i} className="w-hi-doc-line" style={{ width: `${w}%` }} />
            ))}
          </div>
          <figcaption>report.docx</figcaption>
        </figure>

        <figure className="w-hi-file w-hi-txt" style={{ ['--tx' as string]: '96px', ['--ty' as string]: '44px', animationDelay: '0.4s' }}>
          <div className="w-hi-txt-body">
            <span className="w-hi-txt-line" />
            <span className="w-hi-txt-line" />
            <span className="w-hi-txt-line" />
          </div>
          <figcaption>report.txt</figcaption>
        </figure>
      </div>

      <div className="w-hi-captions">
        {captions.map((c, i) => (
          <span key={c} className={`w-hi-cap w-hi-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
