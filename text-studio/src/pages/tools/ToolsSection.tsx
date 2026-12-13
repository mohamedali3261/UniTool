import { useState } from "react";
import { cleanText, type CleanAction } from "../../core/model";
import { tr, type SectionProps } from "../editor/sections/shared";
export function ToolsSection({ design, change, lang }: SectionProps) {
  const [error, setError] = useState(false);
  const actions: { id: CleanAction; ar: string; en: string; desc: string }[] = [
    {
      id: "spaces",
      ar: "تنظيف المسافات",
      en: "Clean whitespace",
      desc: "إزالة المسافات الزائدة وتنظيم الفواصل",
    },
    {
      id: "diacritics",
      ar: "إزالة التشكيل",
      en: "Remove diacritics",
      desc: "حذف الحركات العربية من النص",
    },
    {
      id: "tatweel",
      ar: "إزالة التطويل",
      en: "Remove tatweel",
      desc: "إزالة علامات التطويل (ـ)",
    },
    {
      id: "upper",
      ar: "أحرف إنجليزية كبيرة",
      en: "UPPERCASE",
      desc: "تحويل النص الإنجليزي إلى أحرف كبيرة",
    },
    {
      id: "lower",
      ar: "أحرف إنجليزية صغيرة",
      en: "lowercase",
      desc: "تحويل النص الإنجليزي إلى أحرف صغيرة",
    },
  ];
  return (
    <>
      <p className="hint">
        {tr(
          lang,
          "أدوات نصية فعلية، يمكن التراجع عنها. لا توجد إعادة صياغة أو توليد بالذكاء الاصطناعي.",
          "Real, undoable text operations. No AI generation or rewriting.",
        )}
      </p>
      {error && (
        <p className="notice warning" role="alert">
          {tr(
            lang,
            "النتيجة تتجاوز حد 1500 حرف. لم نغيّر النص؛ قلّل طوله ثم أعد المحاولة.",
            "The result exceeds 1500 characters. Your text is unchanged; shorten it and try again.",
          )}
        </p>
      )}
      <div className="tool-grid">
        {actions.map((a) => (
          <button
            type="button"
            key={a.id}
            className="tool-card"
            onClick={() => {
              const next = cleanText(design.text, a.id);
              if (next.length > 1500) {
                setError(true);
                return;
              }
              setError(false);
              change({ text: next });
            }}
          >
            <strong>{tr(lang, a.ar, a.en)}</strong>
            <small>{tr(lang, a.desc, a.desc)}</small>
          </button>
        ))}
      </div>
    </>
  );
}
