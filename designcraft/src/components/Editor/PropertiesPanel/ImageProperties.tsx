import React, { useState } from 'react';
import { ActiveObjectProperties } from '../../../types';
import {
  FlipHorizontal,
  FlipVertical,
  Sparkles,
  Eye,
  EyeOff,
  Crop,
  RotateCcw,
  Blend,
  Layers,
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';

interface ImagePropertiesProps {
  properties: ActiveObjectProperties;
  onUpdate: (key: string, value: any) => void;
  onApplyFilter: (filterType: string, value?: any) => void;
}

export const ImageProperties: React.FC<ImagePropertiesProps> = ({
  properties,
  onUpdate,
  onApplyFilter
}) => {
  const { t } = useDcLang();
  const [activeTab, setActiveTab] = useState<'softFade' | 'corners' | 'style' | 'filters'>('softFade');

  const fadeTop = properties.fadeTop ?? 0;
  const fadeBottom = properties.fadeBottom ?? 0;
  const fadeLeft = properties.fadeLeft ?? 0;
  const fadeRight = properties.fadeRight ?? 0;
  const fadeRadial = properties.fadeRadial ?? 0;
  const hasAnyFade = fadeTop > 0 || fadeBottom > 0 || fadeLeft > 0 || fadeRight > 0 || fadeRadial > 0;

  const rTL = properties.clipCornerTL ?? 0;
  const rTR = properties.clipCornerTR ?? 0;
  const rBR = properties.clipCornerBR ?? 0;
  const rBL = properties.clipCornerBL ?? 0;

  const hasBorders = properties.hasBorders !== false;
  const maxDimension = Math.max(properties.imageWidth || properties.width || 400, properties.imageHeight || properties.height || 400);
  const maxRadius = Math.round(maxDimension / 2);

  const handleResetAllFades = () => {
    onUpdate('fadeTop', 0);
    onUpdate('fadeBottom', 0);
    onUpdate('fadeLeft', 0);
    onUpdate('fadeRight', 0);
    onUpdate('fadeRadial', 0);
  };

  const handleAllCornersChange = (val: number) => {
    onUpdate('clipCornerTL', val);
    onUpdate('clipCornerTR', val);
    onUpdate('clipCornerBR', val);
    onUpdate('clipCornerBL', val);
  };

  const handleResetCorners = () => {
    onUpdate('clipCornerTL', 0);
    onUpdate('clipCornerTR', 0);
    onUpdate('clipCornerBR', 0);
    onUpdate('clipCornerBL', 0);
  };

  return (
    <div className="space-y-3 text-[var(--fg-ink,#ffffff)]">
      {/* 1. Main Feature Tabs */}
      <div className="grid grid-cols-4 gap-0.5 p-0.5 bg-[var(--fg-subtle,#383838)] rounded-md border border-[var(--fg-border,#3e3e3e)] text-[10.5px] font-semibold text-center">
        <button
          type="button"
          onClick={() => setActiveTab('softFade')}
          className={`py-1 px-1 rounded transition flex items-center justify-center gap-1 ${
            activeTab === 'softFade'
              ? 'bg-[#24795e] text-white'
              : 'text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
          }`}
        >
          <Blend className="w-3 h-3" strokeWidth={1.5} />
          <span>{t.ipFade}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('corners')}
          className={`py-1 px-1 rounded transition flex items-center justify-center gap-1 ${
            activeTab === 'corners'
              ? 'bg-[#24795e] text-white'
              : 'text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
          }`}
        >
          <Crop className="w-3 h-3" strokeWidth={1.5} />
          <span>{t.ipCorners}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`py-1 px-1 rounded transition flex items-center justify-center gap-1 ${
            activeTab === 'style'
              ? 'bg-[#24795e] text-white'
              : 'text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
          }`}
        >
          <Layers className="w-3 h-3" strokeWidth={1.5} />
          <span>{t.ipBorder}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('filters')}
          className={`py-1 px-1 rounded transition flex items-center justify-center gap-1 ${
            activeTab === 'filters'
              ? 'bg-[#24795e] text-white'
              : 'text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)]'
          }`}
        >
          <Sparkles className="w-3 h-3" strokeWidth={1.5} />
          <span>{t.ipFilters}</span>
        </button>
      </div>

      {/* 2. TAB: SOFT GRADIENT EDGE FADE */}
      {activeTab === 'softFade' && (
        <div className="space-y-2.5 animate-fadeIn pb-2 border-b border-[var(--fg-border,#3e3e3e)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-ink,#ffffff)]">
              <Blend className="w-3.5 h-3.5 text-[var(--fg-muted,#b3b3b3)]" strokeWidth={1.5} />
              <span>{t.ipFadeDesc}</span>
            </div>
            {hasAnyFade && (
              <button
                type="button"
                onClick={handleResetAllFades}
                className="flex items-center gap-1 text-[10.5px] text-rose-400 hover:text-rose-300 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.ipClearFade}</span>
              </button>
            )}
          </div>

          <p className="text-[10px] text-[var(--fg-muted,#b3b3b3)] leading-relaxed">
            {t.ipFadeExplanation}
          </p>

          {/* Quick Presets */}
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[var(--fg-muted,#b3b3b3)]">{t.ipFadePresets}</label>
            <div className="grid grid-cols-2 gap-1 text-[10.5px]">
              <button
                type="button"
                onClick={() => {
                  onUpdate('fadeTop', 0);
                  onUpdate('fadeBottom', 45);
                  onUpdate('fadeLeft', 0);
                  onUpdate('fadeRight', 0);
                  onUpdate('fadeRadial', 0);
                }}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipFadeBottom}
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdate('fadeTop', 35);
                  onUpdate('fadeBottom', 35);
                  onUpdate('fadeLeft', 0);
                  onUpdate('fadeRight', 0);
                  onUpdate('fadeRadial', 0);
                }}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipFadeTopBottom}
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdate('fadeTop', 0);
                  onUpdate('fadeBottom', 0);
                  onUpdate('fadeLeft', 35);
                  onUpdate('fadeRight', 35);
                  onUpdate('fadeRadial', 0);
                }}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipFadeSides}
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdate('fadeTop', 0);
                  onUpdate('fadeBottom', 0);
                  onUpdate('fadeLeft', 0);
                  onUpdate('fadeRight', 0);
                  onUpdate('fadeRadial', 50);
                }}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipFadeRadial}
              </button>
            </div>
          </div>

          {/* Individual Edge Sliders */}
          <div className="space-y-2 pt-1.5 border-t border-[var(--fg-border,#3e3e3e)]">
            <div className="text-[10.5px] font-semibold text-[var(--fg-ink,#ffffff)]">{t.ipFadeSliders}</div>

            {[
              [t.ipFadeTop, fadeTop, 'fadeTop'],
              [t.ipFadeBottomEdge, fadeBottom, 'fadeBottom'],
              [t.ipFadeRight, fadeRight, 'fadeRight'],
              [t.ipFadeLeft, fadeLeft, 'fadeLeft'],
              [t.ipFadeRadialFeather, fadeRadial, 'fadeRadial'],
            ].map(([labelText, val, key]) => (
              <div key={String(key)} className="space-y-0.5">
                <div className="flex justify-between text-[10.5px] text-[var(--fg-muted,#b3b3b3)]">
                  <span>{labelText}</span>
                  <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{val}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="90"
                  step="2"
                  value={Number(val)}
                  onChange={(e) => onUpdate(String(key), parseInt(e.target.value) || 0)}
                  className="w-full accent-[#24795e] cursor-pointer h-1.5"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. TAB: CORNER ROUNDING & CLIPPING */}
      {activeTab === 'corners' && (
        <div className="space-y-2.5 animate-fadeIn pb-2 border-b border-[var(--fg-border,#3e3e3e)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-ink,#ffffff)]">
              <Crop className="w-3.5 h-3.5 text-[var(--fg-muted,#b3b3b3)]" strokeWidth={1.5} />
              <span>{t.ipCornersTitle}</span>
            </div>
            {(rTL > 0 || rTR > 0 || rBR > 0 || rBL > 0) && (
              <button
                type="button"
                onClick={handleResetCorners}
                className="flex items-center gap-1 text-[10.5px] text-rose-400 hover:text-rose-300 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.ipSharpCorners}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 text-[10.5px]">
            <button
              type="button"
              onClick={handleResetCorners}
              className={`p-1.5 rounded-md border transition text-center ${
                rTL === 0 && rTR === 0 && rBR === 0 && rBL === 0
                  ? 'bg-[#24795e]/22 border-[#438c6f] text-[var(--fg-accent-ink,#85ccac)]'
                  : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)]'
              }`}
            >
              {t.ipSharpSquare}
            </button>

            <button
              type="button"
              onClick={() => handleAllCornersChange(24)}
              className={`p-1.5 rounded-md border transition text-center ${
                rTL === 24 && rTR === 24 && rBR === 24 && rBL === 24
                  ? 'bg-[#24795e]/22 border-[#438c6f] text-[var(--fg-accent-ink,#85ccac)]'
                  : 'bg-[var(--fg-subtle,#383838)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)]'
              }`}
            >
              {t.ipSoftCard}
            </button>

            <button
              type="button"
              onClick={() => handleAllCornersChange(maxRadius)}
              className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
            >
              {t.ipCircle}
            </button>

            <button
              type="button"
              onClick={() => {
                onUpdate('clipCornerTL', 36);
                onUpdate('clipCornerTR', 36);
                onUpdate('clipCornerBR', 0);
                onUpdate('clipCornerBL', 0);
              }}
              className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
            >
              {t.ipTopRounded}
            </button>

            <button
              type="button"
              onClick={() => {
                onUpdate('clipCornerTL', 0);
                onUpdate('clipCornerTR', 0);
                onUpdate('clipCornerBR', 36);
                onUpdate('clipCornerBL', 36);
              }}
              className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
            >
              {t.ipBottomRounded}
            </button>

            <button
              type="button"
              onClick={() => {
                onUpdate('clipCornerTL', 40);
                onUpdate('clipCornerTR', 0);
                onUpdate('clipCornerBR', 40);
                onUpdate('clipCornerBL', 0);
              }}
              className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
            >
              {t.ipDiagonal}
            </button>
          </div>

          <div className="space-y-1 pt-1.5 border-t border-[var(--fg-border,#3e3e3e)]">
            <div className="flex justify-between text-[10.5px] text-[var(--fg-muted,#b3b3b3)] font-medium">
              <span>{t.ipAllCorners}</span>
              <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{rTL}px</span>
            </div>
            <input
              type="range"
              min="0"
              max={maxRadius}
              value={rTL}
              onChange={(e) => handleAllCornersChange(parseInt(e.target.value) || 0)}
              className="w-full accent-[#24795e] cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-1.5 pt-1.5 border-t border-[var(--fg-border,#3e3e3e)]">
            <label className="text-[10.5px] font-semibold text-[var(--fg-ink,#ffffff)]">{t.ipPerCorner}</label>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {[
                [t.ipTopRight, rTR, 'clipCornerTR'],
                [t.ipTopLeft, rTL, 'clipCornerTL'],
                [t.ipBottomRight, rBR, 'clipCornerBR'],
                [t.ipBottomLeft, rBL, 'clipCornerBL'],
              ].map(([lbl, val, key]) => (
                <div key={String(key)} className="bg-[var(--fg-subtle,#383838)] p-2 rounded-md border border-[var(--fg-border,#3e3e3e)] space-y-1">
                  <div className="flex justify-between text-[10px] text-[var(--fg-muted,#b3b3b3)]">
                    <span>{lbl}</span>
                    <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{val}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={maxRadius}
                    value={Number(val)}
                    onChange={(e) => onUpdate(String(key), parseInt(e.target.value) || 0)}
                    className="w-full accent-[#24795e] cursor-pointer h-1.5"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. TAB: SELECTION OUTLINE & STROKE */}
      {activeTab === 'style' && (
        <div className="space-y-3 animate-fadeIn pb-2 border-b border-[var(--fg-border,#3e3e3e)]">
          <div className="p-2 rounded-md bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-ink,#ffffff)]">
                {hasBorders ? (
                  <Eye className="w-3.5 h-3.5 text-[var(--fg-accent-ink,#85ccac)]" strokeWidth={1.5} />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-amber-400" strokeWidth={1.5} />
                )}
                <span>{t.ipSelectionBox}</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdate('hasBorders', !hasBorders)}
                className={`px-2 py-0.5 text-[10.5px] font-bold rounded transition border ${
                  hasBorders
                    ? 'bg-[#24795e]/22 text-[var(--fg-accent-ink,#85ccac)] border-[#438c6f]'
                    : 'bg-amber-600/25 text-amber-300 border-amber-500/40'
                }`}
              >
                {hasBorders ? t.ipSelectionVisible : t.ipSelectionHidden}
              </button>
            </div>
            <p className="text-[10px] text-[var(--fg-muted,#b3b3b3)]">
              {hasBorders ? t.ipSelectionVisibleDesc : t.ipSelectionHiddenDesc}
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px] text-[var(--fg-muted,#b3b3b3)] font-medium">
              <span>{t.ipBorderWidth}</span>
              <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{properties.strokeWidth ?? 0}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="24"
              value={properties.strokeWidth ?? 0}
              onChange={(e) => onUpdate('strokeWidth', parseInt(e.target.value) || 0)}
              className="w-full accent-[#24795e] cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10.5px] font-semibold text-[var(--fg-ink,#ffffff)]">{t.ipBorderColor}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={properties.stroke || '#24795E'}
                onChange={(e) => {
                  onUpdate('stroke', e.target.value);
                  if (!properties.strokeWidth) onUpdate('strokeWidth', 2);
                }}
                className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
              />
              <input
                type="text"
                value={properties.stroke || '#24795E'}
                onChange={(e) => onUpdate('stroke', e.target.value)}
                className="flex-1 bg-[var(--fg-subtle,#383838)] border border-[var(--fg-border,#3e3e3e)] rounded-md px-2 py-1 text-xs text-[var(--fg-ink,#ffffff)] font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {['#FFFFFF', '#000000', '#24795E', '#438C6F', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'].map((c) => (
              <button
                key={c}
                type="button"
                title={c}
                aria-label={c}
                onClick={() => {
                  onUpdate('stroke', c);
                  if (!properties.strokeWidth) onUpdate('strokeWidth', 2);
                }}
                className="w-5 h-5 rounded-full border border-[var(--fg-border,#3e3e3e)] shadow-sm transition hover:scale-110"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      )}

      {/* 5. TAB: FILTERS & ADJUSTMENTS */}
      {activeTab === 'filters' && (
        <div className="space-y-3 animate-fadeIn pb-2 border-b border-[var(--fg-border,#3e3e3e)]">
          <div className="space-y-1">
            <label className="text-[10.5px] font-semibold text-[var(--fg-ink,#ffffff)]">{t.ipFlipTitle}</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onApplyFilter('flipX')}
                className="flex items-center justify-center gap-1.5 p-1.5 bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] rounded-md text-[11px] transition"
              >
                <FlipHorizontal className="w-3.5 h-3.5 text-[var(--fg-muted,#b3b3b3)]" strokeWidth={1.5} />
                <span>{t.ipFlipH}</span>
              </button>

              <button
                type="button"
                onClick={() => onApplyFilter('flipY')}
                className="flex items-center justify-center gap-1.5 p-1.5 bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] rounded-md text-[11px] transition"
              >
                <FlipVertical className="w-3.5 h-3.5 text-[var(--fg-muted,#b3b3b3)]" strokeWidth={1.5} />
                <span>{t.ipFlipV}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-muted,#b3b3b3)] font-medium">
              <span>{t.ipOpacityLabel}</span>
              <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{Math.round((properties.opacity ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="1"
              step="0.05"
              value={properties.opacity ?? 1}
              onChange={(e) => onUpdate('opacity', parseFloat(e.target.value))}
              className="w-full accent-[#24795e] cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--fg-border,#3e3e3e)]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-ink,#ffffff)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--fg-muted,#b3b3b3)]" strokeWidth={1.5} />
              <span>{t.ipFiltersTitle}</span>
            </div>

            <div className="grid grid-cols-3 gap-1 text-[10.5px]">
              <button
                type="button"
                onClick={() => onApplyFilter('grayscale')}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipGrayscale}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('sepia')}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipSepia}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('invert')}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipInvert}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('brightness', 0.15)}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipBrightness}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('contrast', 0.2)}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipContrast}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('vivid')}
                title={t.ipVividDesc}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipVivid}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('noir')}
                title={t.ipNoirDesc}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition text-center"
              >
                {t.ipNoir}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('warm')}
                title={t.ipWarmDesc}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-amber-400 transition text-center"
              >
                {t.ipWarm}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('cool')}
                title={t.ipCoolDesc}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-[var(--fg-accent-ink,#85ccac)] transition text-center"
              >
                {t.ipCool}
              </button>
              <button
                type="button"
                onClick={() => onApplyFilter('reset')}
                className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-rose-900/30 border border-rose-500/30 text-rose-400 transition text-center"
              >
                {t.ipResetFilters}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
