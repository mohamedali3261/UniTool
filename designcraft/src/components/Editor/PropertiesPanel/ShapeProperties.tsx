import React from 'react';
import { ActiveObjectProperties } from '../../../types';
import { ColorPickerPopover } from '../../Common/ColorPickerPopover';
import { useDcLang } from '../../../hooks/useDcLang';
import { Droplet, Frame, Origami } from 'lucide-react';

interface ShapePropertiesProps {
  properties: ActiveObjectProperties;
  onUpdate: (key: string, value: any) => void;
}

const PropCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}> = ({ icon, title, children }) => (
  <section className="dc-inspector-section space-y-2 pb-2.5 border-b border-[var(--fg-border,#3e3e3e)]">
    <div className="flex items-center gap-1.5">
      <span className="shrink-0 text-[var(--fg-muted,#b3b3b3)] flex items-center justify-center">
        {icon}
      </span>
      <h4 className="text-[11px] font-semibold text-[var(--fg-ink,#ffffff)] truncate">
        {title}
      </h4>
    </div>
    <div className="space-y-2">{children}</div>
  </section>
);

const SliderRow: React.FC<{
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  value_: number;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step, value_, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-muted,#b3b3b3)] font-medium">
      <span>{label}</span>
      <span className="font-mono text-[var(--fg-accent-ink,#85ccac)]">{value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value_}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-[#24795e] cursor-pointer h-1.5 bg-[var(--fg-subtle,#383838)] rounded-lg"
    />
  </div>
);

export const ShapeProperties: React.FC<ShapePropertiesProps> = ({ properties, onUpdate }) => {
  const { t } = useDcLang();
  const isRect = properties.type === 'rect';

  return (
    <div className="space-y-2.5">
      {/* 1. Fill & stroke colors */}
      <PropCard
        title={t.spColorsTitle}
        icon={<Droplet className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        {!['line', 'polyline'].includes(properties.type) && (
          <ColorPickerPopover
            label={t.spFill}
            color={properties.fill || '#24795E'}
            onChange={(color) => onUpdate('fill', color)}
            allowTransparent={true}
          />
        )}

        <ColorPickerPopover
          label={t.spStroke}
          color={properties.stroke || '#438C6F'}
          onChange={(color) => onUpdate('stroke', color)}
          allowTransparent={true}
        />
      </PropCard>

      {/* 2. Corners & stroke width (rect-capable shapes) */}
      <PropCard
        title={t.spAdjustTitle}
        icon={<Frame className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <SliderRow
          label={t.spStrokeWidth}
          value={`${properties.strokeWidth || 0} px`}
          value_={properties.strokeWidth || 0}
          min={0}
          max={30}
          step={1}
          onChange={(v) => onUpdate('strokeWidth', Math.round(v))}
        />

        {isRect && (
          <SliderRow
            label={t.spCornerRadius}
            value={`${properties.rx || 0} px`}
            value_={properties.rx || 0}
            min={0}
            max={120}
            step={2}
            onChange={(v) => {
              const val = Math.round(v);
              onUpdate('rx', val);
              onUpdate('ry', val);
            }}
          />
        )}
      </PropCard>

      {/* 3. Opacity */}
      <PropCard
        title={t.spOpacity}
        icon={<Origami className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <SliderRow
          label={t.spOpacity}
          value={`${Math.round((properties.opacity ?? 1) * 100)}%`}
          value_={properties.opacity ?? 1}
          min={0.1}
          max={1}
          step={0.05}
          onChange={(v) => onUpdate('opacity', v)}
        />
      </PropCard>
    </div>
  );
};
