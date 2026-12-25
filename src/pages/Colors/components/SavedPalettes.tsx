import { useState } from "react";
import { ArrowUpLeft, Bookmark, Plus, Trash2 } from "lucide-react";
import { copy, type Lang } from "../data";
import { useSavedPalettes } from "../useSavedPalettes";
import type { PaletteStudio } from "../usePaletteStudio";

export function SavedPalettes({ studio, lang, notify }: { studio: PaletteStudio; lang: Lang; notify: (message: string) => void }) {
  const t = copy[lang];
  const [name, setName] = useState("");
  const { savedPalettes, savePalette, deleteSavedPalette } = useSavedPalettes();

  const save = () => {
    if (!savePalette(studio.palette, name)) {
      notify(t.savedNameRequired);
      return;
    }
    setName("");
    notify(t.savedSaved);
  };
  const apply = (colors: string[]) => {
    studio.applyPreset(colors);
    notify(t.savedApplied);
  };
  const date = (timestamp: number) => new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { month: "short", day: "numeric" }).format(timestamp);

  return (
    <section className="saved-section section-shell" aria-labelledby="saved-title">
      <div className="section-heading-row">
        <div><span className="section-kicker"><Bookmark size={13} />{t.savedEyebrow}</span><h2 id="saved-title">{t.savedTitle}</h2><p>{t.savedDescription}</p></div>
      </div>
      <div className="saved-workspace">
        <div className="save-palette-card">
          <span className="save-palette-icon"><Bookmark size={20} /></span>
          <h3>{t.savedCurrentTitle}</h3>
          <p>{t.savedCurrentDescription}</p>
          <label className="saved-name-field"><span>{t.savedNameLabel}</span><input value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") save(); }} placeholder={t.savedNamePlaceholder} maxLength={80} /></label>
          <button className="studio-button primary" type="button" onClick={save} disabled={!name.trim()}><Plus size={16} />{t.savePalette}</button>
          <div className="save-palette-preview">{studio.palette.map((color, index) => <i key={`${color}-${index}`} data-color={color} style={{ backgroundColor: color }} />)}</div>
        </div>
        <div className="saved-list" aria-live="polite">
          {savedPalettes.length === 0 ? (
            <div className="saved-empty"><Bookmark size={28} /><h3>{t.savedEmpty}</h3><p>{t.savedEmptyHint}</p></div>
          ) : savedPalettes.map((item) => (
            <article className="saved-item" key={item.id}>
              <div className="saved-item-colors" aria-hidden="true">{item.colors.map((color, index) => <i key={`${color}-${index}`} data-color={color} style={{ backgroundColor: color }} />)}</div>
              <div className="saved-item-info"><h3>{item.name}</h3><span>{item.colors.length} {t.colorsCount} · {date(item.createdAt)}</span></div>
              <div className="saved-item-actions"><button type="button" className="saved-apply" onClick={() => apply(item.colors)}>{t.savedApply}<ArrowUpLeft size={13} /></button><button type="button" className="saved-delete" onClick={() => { deleteSavedPalette(item.id); notify(t.savedDeleted); }} aria-label={`${t.savedDelete}: ${item.name}`} title={t.savedDelete}><Trash2 size={15} /></button></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
