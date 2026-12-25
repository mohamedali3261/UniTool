/**
 * The live text preview and its single composition surface.
 *
 * The preview always renders one text run with the edited FontFace, so Arabic
 * joining and RTL stay with the browser's font engine. Words and sentences are
 * appended to the same saved sample; there is no second preview to maintain.
 */
import { useMemo, useState } from 'react';
import { Type, ImageDown, AlignRight, AlignLeft, AlignCenter, Plus, CornerDownLeft } from 'lucide-react';
import { useFontLab, previewFontStyle } from '../../state/FontLabContext';
import { downloadBlob, glyphPngDataUrl } from '../../core/exporter';
import { ActionButton, Field, PanelCard, Segmented, Slider } from '../../ui/controls';
import { glyphState } from '../../core/project';
import { contoursToPathData } from '../../core/outline';
import { glyphPreviewFrame } from '../../core/geometry';
import {
  appendComposedText,
  composedGlyphCharacter,
  type CompositionMode,
  type PreviewScript,
} from '../../core/compose';

const SAMPLES = {
  arabic: ['بسم الله الرحمن الرحيم', 'الخط العربي هندسة وروح', 'صمّم حروفك بنفسك', 'لا يأس مع الحياة'],
  latin: ['Hamburgefonts 0123', 'The quick brown fox jumps', 'Aa Bb Cc Dd Ee', 'Kerning AVATAR To.'],
};

type Alignment = 'start' | 'center' | 'end';

export function PreviewDesk() {
  const { state, dispatch, font, index, ar } = useFontLab();
  const [script, setScript] = useState<PreviewScript>('arabic');
  const [align, setAlign] = useState<Alignment>('end');
  const [draft, setDraft] = useState('');
  const size = state.doc.sample.size;

  const text = script === 'arabic' ? state.doc.sample.arabic : state.doc.sample.latin;
  const updateSample = (value: string) => {
    const doc = { ...state.doc, sample: { ...state.doc.sample, [script]: value } };
    dispatch({ type: 'document', doc, labelAr: 'نص المعاينة', labelEn: 'Sample text' });
  };

  const setSize = (value: number) => {
    const doc = { ...state.doc, sample: { ...state.doc.sample, size: value } };
    dispatch({ type: 'document', doc, labelAr: 'حجم المعاينة', labelEn: 'Preview size' });
  };

  const changeScript = (value: PreviewScript) => {
    setScript(value);
    setDraft('');
  };

  const selected = font && state.selection.glyph ? font.glyphs.get(state.selection.glyph) : null;
  const selectedContours = selected ? glyphState(state.doc, selected).contours : [];
  const selectedEntry = useMemo(
    () => index.find((entry) => entry.name === state.selection.glyph || Object.values(entry.forms).some((name) => name === state.selection.glyph)),
    [index, state.selection.glyph],
  );
  const selectedCharacter = composedGlyphCharacter(index, state.selection.glyph);
  const canAddSelected = Boolean(selectedCharacter && selectedEntry?.script === script);
  const frame = useMemo(
    () => glyphPreviewFrame(selectedContours, state.doc.metrics.unitsPerEm),
    [selectedContours, state.doc.metrics.unitsPerEm],
  );
  const path = useMemo(
    () => contoursToPathData(selectedContours, state.doc.metrics.unitsPerEm),
    [selectedContours, state.doc.metrics.unitsPerEm],
  );

  const appendDraft = (mode: CompositionMode) => {
    if (!draft.trim()) return;
    updateSample(appendComposedText(text, draft, mode));
    setDraft('');
  };

  const addSelected = () => {
    if (!canAddSelected || !selectedCharacter) return;
    // Append to the draft, not as separate spans: the next preview remains one
    // shaped text run, including when the selected glyph is an Arabic form.
    setDraft((current) => `${current}${selectedCharacter}`);
  };

  const downloadPng = (zoom: number) => {
    const url = glyphPngDataUrl(selectedContours, state.doc.metrics.unitsPerEm, 512 * zoom, '#123a2e');
    if (!url) return;
    const response = fetch(url);
    void response.then((result) => result.blob()).then((blob) => downloadBlob(blob, `${state.selection.glyph || 'glyph'}-${zoom}x.png`, 'image/png'));
  };

  // Long lines shrink a little, while explicit newlines remain independent.
  const longestLine = Math.max(1, ...text.split('\n').map((line) => line.length));
  const canvasSize = Math.max(28, Math.min(size, Math.round(1150 / Math.max(6, longestLine))));
  const direction = script === 'arabic' ? 'rtl' : 'ltr';

  return (
    <PanelCard
      className="fl-preview-card"
      title={ar ? 'معاينة النص' : 'Live text preview'}
      icon={<Type size={15} />}
      actions={
        <Segmented<PreviewScript>
          ariaLabel={ar ? 'نص المعاينة' : 'Preview script'}
          value={script}
          onChange={changeScript}
          options={[
            { value: 'arabic', label: ar ? 'عربي' : 'Arabic' },
            { value: 'latin', label: ar ? 'لاتيني' : 'Latin' },
          ]}
        />
      }
    >
      <div className="fl-preview-layout">
        <div className="fl-preview-workspace">
          <div className={`fl-preview-canvas is-${script}`} dir={direction} style={{ textAlign: align }}>
            <p style={previewFontStyle(canvasSize)}>{text || (ar ? 'اكتب نصاً للمعاينة…' : 'Type sample text…')}</p>
          </div>

          <div className="fl-preview-controls">
            <Field label={ar ? 'الحجم' : 'Size'} hint={`${size}px`}>
              <Slider ariaLabel={ar ? 'حجم المعاينة' : 'Preview size'} min={32} max={280} value={size} onChange={setSize} />
            </Field>
            <Field label={ar ? 'المحاذاة' : 'Align'}>
              <div className="fl-op-row fl-align-row">
                <ActionButton icon={<AlignLeft size={14} />} active={align === 'start'} onClick={() => setAlign('start')}>{ar ? 'يسار' : 'Left'}</ActionButton>
                <ActionButton icon={<AlignCenter size={14} />} active={align === 'center'} onClick={() => setAlign('center')}>{ar ? 'وسط' : 'Center'}</ActionButton>
                <ActionButton icon={<AlignRight size={14} />} active={align === 'end'} onClick={() => setAlign('end')}>{ar ? 'يمين' : 'Right'}</ActionButton>
              </div>
            </Field>
          </div>

          <div className="fl-compose">
            <Field label={ar ? 'ركّب كلمة أو جملة' : 'Compose a word or sentence'}>
              <div className="fl-compose-input-row">
                <input
                  className="fl-compose-input"
                  value={draft}
                  dir={direction}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      appendDraft('word');
                    }
                  }}
                  aria-label={ar ? 'ركّب كلمة أو جملة' : 'Compose a word or sentence'}
                  placeholder={ar ? 'اكتب كلمة أو جملة…' : 'Type a word or sentence…'}
                />
                <ActionButton
                  icon={<Plus size={14} />}
                  onClick={addSelected}
                  disabled={!canAddSelected}
                  title={canAddSelected ? (ar ? 'إضافة الحرف المحدد إلى التركيب' : 'Add the selected glyph to the composition') : (ar ? 'اختر حرفاً من النص الحالي' : 'Choose a glyph from this script')}
                >
                  {selectedCharacter && canAddSelected ? selectedCharacter : (ar ? 'الحرف' : 'Glyph')}
                </ActionButton>
              </div>
            </Field>
            <div className="fl-op-row fl-compose-actions">
              <ActionButton tone="primary" icon={<Plus size={14} />} onClick={() => appendDraft('word')} disabled={!draft.trim()}>
                {ar ? 'إضافة كلمة' : 'Add word'}
              </ActionButton>
              <ActionButton icon={<CornerDownLeft size={14} />} onClick={() => appendDraft('sentence')} disabled={!draft.trim()}>
                {ar ? 'إضافة جملة' : 'Add sentence'}
              </ActionButton>
            </div>
          </div>

          <details className="fl-preview-more">
            <summary>{ar ? 'تعديل النص الكامل والنماذج' : 'Edit full text & samples'}</summary>
            <div className="fl-preview-more-body">
              <textarea
                className="fl-preview-input"
                value={text}
                dir={direction}
                onChange={(event) => updateSample(event.target.value)}
                aria-label={ar ? 'تحرير نص المعاينة' : 'Edit sample text'}
                rows={3}
              />
              <div className="fl-sample-chips">
                {SAMPLES[script].map((sample) => (
                  <button key={sample} type="button" onClick={() => updateSample(sample)}>
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </details>
        </div>

        <aside className="fl-preview-side" aria-label={ar ? 'صورة الحرف المحدد' : 'Selected glyph image'}>
          <div className="fl-glyph-output-head">
            <ImageDown size={15} />
            <strong>{ar ? 'صورة الحرف' : 'Glyph image'}</strong>
          </div>
          {selected ? (
            <div className="fl-png-row">
              <div className="fl-png-preview">
                <svg viewBox={`${frame.x} ${frame.y} ${frame.size} ${frame.size}`} aria-hidden="true">
                  <path d={path} fill="currentColor" />
                </svg>
              </div>
              <div className="fl-op-row">
                <ActionButton onClick={() => downloadPng(1)}>PNG 512</ActionButton>
                <ActionButton onClick={() => downloadPng(2)}>PNG 1024</ActionButton>
              </div>
            </div>
          ) : (
            <p className="fl-empty">{ar ? 'اختر حرفاً لتصديره صورة.' : 'Select a glyph to export it as an image.'}</p>
          )}
        </aside>
      </div>
    </PanelCard>
  );
}
