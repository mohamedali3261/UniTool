import { Field, tr, type SectionProps } from "./shared";
import { statistics } from "../../../core/model";
export function TextSection({ design: d, change, lang }: SectionProps) {
  const s = statistics(d.text);
  return (
    <>
      <div className="section-group">
        <h3 className="group-label">
          {tr(lang, "المحتوى", "Content")}
        </h3>
        <p className="hint">
          {tr(
            lang,
            "اكتب جملتك، وسيظهر شكلها فورًا. القوالب تغيّر التصميم ولا تستبدل كلامك.",
            "Write your words. Templates change the look — never your message.",
          )}
        </p>
        <Field label={tr(lang, "النص الرئيسي", "Main text")}>
          <textarea
            dir="auto"
            rows={5}
            value={d.text}
            maxLength={1500}
            placeholder={tr(
              lang,
              "اكتب نصك هنا...",
              "Type your text here...",
            )}
            onChange={(e) => change({ text: e.target.value })}
          />
        </Field>
        <div className="stats-bar">
          <span className="stat-item">
            <strong>{s.words}</strong> {tr(lang, "كلمة", "words")}
          </span>
          <span className="stat-item">
            <strong>{s.characters}</strong> {tr(lang, "حرف", "characters")}
          </span>
          <span className="stat-item">
            <strong>{s.lines}</strong> {tr(lang, "سطر", "lines")}
          </span>
          <span className="stat-item">
            <strong>{d.text.length}</strong> / 1500
          </span>
        </div>
      </div>

      <div className="section-group">
        <h3 className="group-label">{tr(lang, "التوقيع", "Signature")}</h3>
        <Field
          label={tr(lang, "توقيع أو عبارة صغيرة", "Signature or caption")}
        >
          <input
            dir="auto"
            value={d.signature}
            maxLength={100}
            placeholder={tr(lang, "توقيعك هنا...", "Your signature...")}
            onChange={(e) => change({ signature: e.target.value })}
          />
        </Field>
      </div>

      <div className="section-group">
        <h3 className="group-label">
          {tr(lang, "إعدادات النص", "Text settings")}
        </h3>
        <Field label={tr(lang, "اتجاه النص", "Text direction")}>
          <select
            value={d.direction}
            onChange={(e) =>
              change({ direction: e.target.value as typeof d.direction })
            }
          >
            <option value="auto">{tr(lang, "تلقائي", "Automatic")}</option>
            <option value="rtl">
              {tr(lang, "من اليمين لليسار", "Right to left")}
            </option>
            <option value="ltr">
              {tr(lang, "من اليسار لليمين", "Left to right")}
            </option>
          </select>
        </Field>
      </div>
    </>
  );
}
