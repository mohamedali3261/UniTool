import './howItWorks.css';

interface Props {
  lang: 'ar' | 'en';
}

const BASE = '/tools/pdf-to-word';

/**
 * Looping motion graphic for PDF → Word (6s loop):
 * 1) a real report page slides in as a PDF card,
 * 2) a scan line reads the text,
 * 3) a Word card (laptop preview) and a plain-text card fly out.
 * Direction follows the reading direction (--dir: 1 LTR, -1 RTL).
 */
export function HowItWorks({ lang }: Props) {
  const ar = lang === 'ar';
  const captions = ar
    ? ['1 · افتح ملف PDF', '2 · النص يُقرأ ويتحول إلى فقرات', '3 · حمّل Word أو نص']
    : ['1 · Open a PDF', '2 · Text is read into paragraphs', '3 · Download Word or text'];
  const paraLines = ar ? [88, 96, 70, 84, 58] : [92, 78, 96, 64, 46];

  return (
    <div className="w2-how" dir={ar ? 'rtl' : 'ltr'} style={{ ['--dir' as string]: ar ? -1 : 1 }} aria-hidden="true">
      <div className="w2-stage">
        <figure className="w2-pdf">
          <span className="w2-pdf-chip">PDF</span>
          <img src={`${BASE}/doc-page.jpg`} alt="" draggable={false} />
          <span className="w2-scan" />
          <figcaption>report.pdf · 3</figcaption>
        </figure>

        <figure className="w2-file w2-docx">
          <div className="w2-doc-head">
            <span className="w2-badge">W</span>
            <span className="w2-doc-title">{ar ? 'تقرير' : 'report.docx'}</span>
          </div>
          <img className="w2-doc-preview" src={`${BASE}/laptop-doc.jpg`} alt="" draggable={false} />
          <div className="w2-doc-body">
            {paraLines.map((w, i) => (
              <span key={i} className="w2-doc-line" style={{ width: `${w}%` }} />
            ))}
          </div>
          <figcaption>{ar ? 'ملف Word' : 'Word · editable'}</figcaption>
        </figure>

        <figure className="w2-file w2-txt">
          <img className="w2-txt-preview" src={`${BASE}/notebook.jpg`} alt="" draggable={false} />
          <div className="w2-txt-body">
            <span className="w2-txt-line" />
            <span className="w2-txt-line" />
            <span className="w2-txt-line" />
          </div>
          <figcaption>report.txt</figcaption>
        </figure>
      </div>

      <div className="w2-captions">
        {captions.map((c, i) => (
          <span key={c} className={`w2-cap w2-cap-${i}`}>{c}</span>
        ))}
      </div>
    </div>
  );
}
