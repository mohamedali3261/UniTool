import { Check, X } from "lucide-react";
import { contrastRatio } from "../../Colors/colorUtils";
import type { WebsiteTheme } from "../../Colors/websiteUtils";
import type { Lang } from "../data";
import { previewUiCopy } from "../previewLabCopy";
import type { PreviewAccessibility } from "../previewTypes";

export function AccessibilityReport({ lang, theme, accessibility, onFix }: { lang: Lang; theme: WebsiteTheme; accessibility: PreviewAccessibility; onFix: (key: keyof PreviewAccessibility) => void }) {
  const ui = previewUiCopy[lang];
  const bodyRatio = contrastRatio(theme.text, theme.background);
  const accentRatio = contrastRatio(accessibility.accent ? theme.text : theme.primary, theme.background);
  const accentIssue = accentRatio < 4.5;
  return <div className="preview-accessibility" aria-live="polite">
    <h3>{lang === "ar" ? "تباين الألوان" : "Palette accessibility"}</h3>
    <div className="accessibility-checks">
      <span className={bodyRatio >= 4.5 ? "is-pass" : "is-fail"}>{bodyRatio >= 4.5 ? <Check size={13} /> : <X size={13} />}<b dir="ltr">{bodyRatio.toFixed(2)}:1</b><small>{ui.accessibilityBody} · {bodyRatio >= 4.5 ? ui.pass : ui.issue}</small></span>
      <span className={accentIssue ? "is-fail" : "is-pass"} data-accessibility-issue={accentIssue ? "accent" : undefined}>{accentIssue ? <X size={13} /> : <Check size={13} />}<b dir="ltr">{accentRatio.toFixed(2)}:1</b><small>{ui.accessibilityAccent} · {accentIssue ? ui.issue : ui.pass}</small>{accentIssue && <button type="button" onClick={() => onFix("accent")}>{ui.fixAccent}</button>}</span>
      <span className={accessibility.targets ? "is-pass" : "is-fail"} data-accessibility-issue={!accessibility.targets ? "targets" : undefined}>{accessibility.targets ? <Check size={13} /> : <X size={13} />}<b dir="ltr">{accessibility.targets ? "44" : "32"}px</b><small>{ui.accessibilityTargets} · {accessibility.targets ? ui.pass : ui.issue}</small>{!accessibility.targets && <button type="button" onClick={() => onFix("targets")}>{ui.fixTargets}</button>}</span>
    </div>
    <small className="accessibility-note">{ui.accessibilityNote}</small>
  </div>;
}
