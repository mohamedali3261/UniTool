import { Check, Copy, Download, FileJson, FileText, Code2 } from "lucide-react";
import { copy, type Lang } from "../data";
import { copyText, downloadText, paletteToCss, paletteToJson, paletteToText } from "../exportUtils";
import { tailwindConfig, websiteTokensCss } from "../websiteUtils";
import type { PaletteStudio } from "../usePaletteStudio";

type ExportFormat = "css" | "json" | "txt" | "tokens" | "tailwind";

export function PaletteExport({ studio, lang, notify }: { studio: PaletteStudio; lang: Lang; notify: (message: string) => void }) {
  const t = copy[lang];
  const { palette } = studio;
  const copyAll = async () => {
    const copied = await copyText(paletteToText(palette));
    notify(copied ? t.copied : t.copyFailed);
  };
  const download = (format: ExportFormat) => {
    if (format === "css") downloadText("unitool-palette.css", paletteToCss(palette), "text/css");
    if (format === "json") downloadText("unitool-palette.json", paletteToJson(palette), "application/json");
    if (format === "txt") downloadText("unitool-palette.txt", paletteToText(palette));
    if (format === "tokens") downloadText("unitool-website-tokens.css", websiteTokensCss(palette), "text/css");
    if (format === "tailwind") downloadText("tailwind.config.js", tailwindConfig(palette), "text/javascript");
    notify(format === "tokens" || format === "tailwind" ? t.tokensDownloaded : t.downloaded);
  };
  return (
    <section className="export-section section-shell" id="export" aria-labelledby="export-title">
      <div className="export-card">
        <div className="export-copy"><span className="section-kicker">{t.exportEyebrow}</span><h2 id="export-title">{t.exportTitle}</h2><p>{t.exportDescription}</p></div>
        <div className="export-actions">
          <button className="studio-button primary" type="button" onClick={() => void copyAll()}><Copy size={16} />{t.copyAll}</button>
          <button className="studio-button secondary" type="button" onClick={() => download("css")}><Code2 size={16} />{t.downloadCss}</button>
          <button className="studio-button secondary" type="button" onClick={() => download("json")}><FileJson size={16} />{t.downloadJson}</button>
          <button className="studio-button secondary" type="button" onClick={() => download("txt")}><FileText size={16} />{t.downloadText}</button>
          <button className="studio-button secondary" type="button" onClick={() => download("tokens")}><Code2 size={16} />{t.downloadTokens}</button>
          <button className="studio-button secondary" type="button" onClick={() => download("tailwind")}><FileJson size={16} />{t.downloadTailwind}</button>
        </div>
      </div>
      <div className="export-code-card">
        <div className="export-code-heading"><span><Code2 size={15} />{t.cssPreview}</span><button type="button" onClick={() => void copyText(paletteToCss(palette)).then((ok) => notify(ok ? t.copied : t.copyFailed))} aria-label={t.copy}><Copy size={15} /></button></div>
        <pre dir="ltr"><code>{paletteToCss(palette)}</code></pre>
      </div>
      <div className="export-footnote"><Download size={14} /><span>UniTool · {palette.length} {t.colorsCount}</span><Check size={14} /></div>
    </section>
  );
}
