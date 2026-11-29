import { perfumeReadyTemplates, type PerfumeReadyId } from "./perfumeReady";
export function PerfumeReadyTemplates({
  ar,
  choose,
  resume,
}: {
  ar: boolean;
  choose: (id: PerfumeReadyId) => void;
  resume?: () => void;
}) {
  return (
    <section className="lx-perfume-ready" data-testid="perfume-ready-templates">
      <header>
        <div>
          <small>PERFUME / READY-TO-CUSTOMIZE</small>
          <h2>{ar ? "قوالب عطور جاهزة" : "Ready-made perfume templates"}</h2>
          <p>
            {ar
              ? "علبة عطر بغلاف كتاب، صينية داخلية فاتحة ولسان إغلاق مثلث. اختر الهوية وابدأ التعديل مباشرة."
              : "Book-wrap perfume packaging with a light inner tray and triangular closure. Pick a palette and start customizing."}
          </p>
        </div>
        <span>{ar ? "قسم العطور" : "PERFUME COLLECTION"}</span>
      </header>
      {resume && (
        <button className="lx-perfume-resume" onClick={resume}>
          {ar
            ? "متابعة آخر تصميم عطر محفوظ"
            : "Resume last saved perfume design"}
        </button>
      )}
      <div className="lx-perfume-template-grid">
        {perfumeReadyTemplates.map((p) => (
          <button
            key={p.id}
            aria-label={ar ? `تخصيص قالب ${p.ar}` : `Customize ${p.en}`}
            onClick={() => choose(p.id)}
          >
            <svg viewBox="0 0 280 180" aria-hidden="true">
              <defs>
                <pattern
                  id={`perfume-motif-${p.id}`}
                  width="15"
                  height="15"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M7 2Q13 7 7 12Q1 7 7 2ZM7 4v7"
                    stroke={p.accent}
                    opacity=".45"
                    fill="none"
                  />
                </pattern>
              </defs>
              <path
                d="M82 100L166 76L226 105L138 137Z"
                fill={p.lining}
                stroke={p.accent}
              />
              <path
                d="M82 100v22l56 34 88-29v-22l-88 32Z"
                fill={p.lining}
                stroke={p.accent}
              />
              <path
                d="M82 100L65 32L148 15L166 76Z"
                fill={p.color}
                stroke={p.accent}
              />
              <path
                d="M82 100L65 32L148 15L166 76Z"
                fill={`url(#perfume-motif-${p.id})`}
              />
              <path
                d="M166 76l23-30 37 59-37 11Z"
                fill={p.color}
                stroke={p.accent}
              />
              <path d="M99 104l61-18 43 21-63 20Z" fill="#252b29" />
              <rect
                x="137"
                y="100"
                width="25"
                height="9"
                rx="1"
                fill={p.accent}
                transform="rotate(-16 149 104)"
              />
              <text
                x="113"
                y="66"
                textAnchor="middle"
                fontSize="8"
                fill={p.accent}
                transform="rotate(-12 113 66)"
              >
                YOUR BRAND
              </text>
            </svg>
            <strong>{ar ? p.ar : p.en}</strong>
            <small>
              {ar
                ? "غلاف مزخرف · لسان مثلث · بطانة"
                : "Patterned wrap · Triangle flap · Insert"}
            </small>
            <span>{ar ? "تخصيص القالب ←" : "Customize template →"}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
