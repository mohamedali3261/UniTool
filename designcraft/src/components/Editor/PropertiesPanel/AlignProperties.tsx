import React, { useState } from 'react';
import {
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  Copy,
  Trash2,
  Lock,
  Unlock,
  MoveVertical,
  Import
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';
import type { DistributionAxis } from '../../../advanced/core/arrange';

interface AlignPropertiesProps {
  selectedObjectCount: number;
  onDistribute: (axis: DistributionAxis, spacing?: number) => void;
  onAlign: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  isLocked: boolean;
  onToggleLock: () => void;
}

const PropCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}> = ({ icon, title, children }) => (
  <section className="dc-inspector-section space-y-2 pb-2.5 border-b border-[var(--fg-border,#3e3e3e)] last:border-b-0">
    <div className="flex items-center gap-1.5">
      <span className="shrink-0 text-[var(--fg-muted,#b3b3b3)] flex items-center justify-center">
        {icon}
      </span>
      <h4 className="text-[11px] font-semibold text-[var(--fg-ink,#ffffff)] truncate">
        {title}
      </h4>
    </div>
    <div>{children}</div>
  </section>
);

export const AlignProperties: React.FC<AlignPropertiesProps> = ({
  selectedObjectCount,
  onDistribute,
  onAlign,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onDuplicate,
  onDelete,
  isLocked,
  onToggleLock
}) => {
  const { t } = useDcLang();
  const [spacing, setSpacing] = useState('');
  const canDistribute = selectedObjectCount >= 3;
  const requestedSpacing = spacing.trim() === '' ? undefined : Number(spacing);
  return (
    <div className="space-y-2.5">
      <PropCard
        title={t.apDistributeTitle}
        icon={<AlignHorizontalDistributeCenter className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <label className="mb-1.5 flex items-center justify-between gap-2 text-[9px] text-[var(--fg-muted,#b3b3b3)]">
          <span>{t.apSpacing}</span>
          <span className="text-[8px]">{t.apPixels}</span>
        </label>
        <input
          data-testid="distribution-spacing-input"
          aria-label={t.apSpacing}
          type="number"
          min="0"
          step="1"
          inputMode="decimal"
          value={spacing}
          onChange={(event) => setSpacing(event.target.value)}
          placeholder={t.apAutoSpacing}
          className="mb-1.5 w-full rounded-md border border-[var(--fg-border,#3e3e3e)] bg-[var(--fg-subtle,#383838)] px-2 py-1.5 text-[10px] text-[var(--fg-ink,#fff)] outline-none focus:border-[#438c6f]"
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="distribute-horizontal"
            title={t.apDistributeHorizontal}
            disabled={!canDistribute}
            onClick={() => onDistribute('horizontal', requestedSpacing)}
            className="flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--fg-border,#3e3e3e)] bg-[var(--fg-subtle,#383838)] px-1.5 text-[9px] font-semibold text-[var(--fg-ink,#fff)] transition hover:border-[#438c6f] hover:bg-[var(--fg-hover,#424242)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <AlignHorizontalDistributeCenter className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>{t.apDistributeHorizontal}</span>
          </button>
          <button
            type="button"
            data-testid="distribute-vertical"
            title={t.apDistributeVertical}
            disabled={!canDistribute}
            onClick={() => onDistribute('vertical', requestedSpacing)}
            className="flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--fg-border,#3e3e3e)] bg-[var(--fg-subtle,#383838)] px-1.5 text-[9px] font-semibold text-[var(--fg-ink,#fff)] transition hover:border-[#438c6f] hover:bg-[var(--fg-hover,#424242)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <AlignVerticalDistributeCenter className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>{t.apDistributeVertical}</span>
          </button>
        </div>
        <p className="mt-1.5 text-[8px] leading-relaxed text-[var(--fg-dim,#8a8a8a)]">
          {t.apDistributeHint}
        </p>
      </PropCard>

      {/* Canvas alignment grid */}
      <PropCard
        title={t.apTitle}
        icon={<AlignCenter className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <div className="grid grid-cols-6 gap-1">
          <button
            type="button"
            title={t.apAlignRight}
            onClick={() => onAlign('right')}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition flex justify-center"
          >
            <AlignRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            title={t.apAlignCenterH}
            onClick={() => onAlign('center')}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition flex justify-center"
          >
            <AlignCenter className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            title={t.apAlignLeft}
            onClick={() => onAlign('left')}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition flex justify-center"
          >
            <AlignLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            title={t.apAlignTop}
            onClick={() => onAlign('top')}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition flex justify-center"
          >
            <AlignStartVertical className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            title={t.apAlignCenterV}
            onClick={() => onAlign('middle')}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition flex justify-center"
          >
            <AlignCenterVertical className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            title={t.apAlignBottom}
            onClick={() => onAlign('bottom')}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] transition flex justify-center"
          >
            <AlignEndVertical className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </PropCard>

      {/* 2. Layer ordering */}
      <PropCard
        title={t.apLayerOrder}
        icon={<MoveVertical className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            title={t.apBringFront}
            onClick={onBringToFront}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] transition flex flex-col items-center gap-0.5 text-[9px] font-medium"
          >
            <ChevronsUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t.apToFront}</span>
          </button>
          <button
            type="button"
            title={t.apForward}
            onClick={onBringForward}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] transition flex flex-col items-center gap-0.5 text-[9px] font-medium"
          >
            <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t.apToForward}</span>
          </button>
          <button
            type="button"
            title={t.apBackward}
            onClick={onSendBackward}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] transition flex flex-col items-center gap-0.5 text-[9px] font-medium"
          >
            <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t.apToBackward}</span>
          </button>
          <button
            type="button"
            title={t.apToBack}
            onClick={onSendToBack}
            className="p-1.5 rounded-md bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-[var(--fg-muted,#b3b3b3)] hover:text-[var(--fg-ink,#ffffff)] transition flex flex-col items-center gap-0.5 text-[9px] font-medium"
          >
            <ChevronsDown className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t.apToBottom}</span>
          </button>
        </div>
      </PropCard>

      {/* 3. Quick actions: duplicate / lock / delete */}
      <PropCard
        title={t.apQuickActions}
        icon={<Import className="w-3.5 h-3.5" strokeWidth={1.5} />}
      >
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={onDuplicate}
            className="flex items-center justify-center gap-1 py-1.5 px-1.5 bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border border-[var(--fg-border,#3e3e3e)] text-[10px] font-medium text-[var(--fg-ink,#ffffff)] rounded-md transition"
          >
            <Copy className="w-3 h-3 text-[var(--fg-muted,#b3b3b3)] shrink-0" strokeWidth={1.5} />
            <span className="truncate">{t.apDuplicate}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLock}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 border text-[10px] font-medium rounded-md transition ${
              isLocked
                ? 'bg-[#24795e]/22 border-[#438c6f] text-[#85ccac]'
                : 'bg-[var(--fg-subtle,#383838)] hover:bg-[var(--fg-hover,#424242)] border-[var(--fg-border,#3e3e3e)] text-[var(--fg-ink,#ffffff)]'
            }`}
          >
            {isLocked ? (
              <Lock className="w-3 h-3 shrink-0" strokeWidth={1.5} />
            ) : (
              <Unlock className="w-3 h-3 shrink-0 text-[var(--fg-muted,#b3b3b3)]" strokeWidth={1.5} />
            )}
            <span className="truncate">{isLocked ? t.apLocked : t.apLock}</span>
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="flex items-center justify-center gap-1 py-1.5 px-1.5 bg-[var(--fg-subtle,#383838)] hover:bg-rose-900/25 border border-[var(--fg-border,#3e3e3e)] hover:border-rose-500/50 text-[10px] font-medium text-rose-400 rounded-md transition"
          >
            <Trash2 className="w-3 h-3 shrink-0" strokeWidth={1.5} />
            <span className="truncate">{t.apDelete}</span>
          </button>
        </div>
      </PropCard>
    </div>
  );
};
