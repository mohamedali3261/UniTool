import { cn } from '../../../lib/utils';
import type { WordPdfOptions, PageSize, MarginPreset, Quality, TextDirection } from '../types';

interface Props {
  lang: 'ar' | 'en';
  options: WordPdfOptions;
  disabled: boolean;
  onChange: (next: Partial<WordPdfOptions>) => void;
}

const Segment = <T extends string | number>({
  value, options, onChange, disabled,
}: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; disabled: boolean }) => (
  <div className="grid gap-1 p-1 bg-[#0F1115] rounded-lg" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
    {options.map(o => (
      <button
        key={String(o.id)}
        type="button"
        disabled={disabled}
        onClick={() => onChange(o.id)}
        aria-pressed={value === o.id}
        className={cn(
          'py-1.5 rounded-md text-[10px] font-semibold transition-colors disabled:opacity-40',
          value === o.id ? 'bg-emerald-600 text-white shadow' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5',
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2">
    <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{title}</h3>
    {children}
  </section>
);

export function SettingsPanel({ lang, options, disabled, onChange }: Props) {
  const ar = lang === 'ar';
  return (
    <div className="space-y-5">
      <Group title={ar ? 'حجم الصفحة' : 'Page size'}>
        <Segment<PageSize>
          value={options.pageSize}
          disabled={disabled}
          onChange={v => onChange({ pageSize: v })}
          options={[{ id: 'a4', label: 'A4' }, { id: 'letter', label: 'Letter' }]}
        />
        <Segment<'portrait' | 'landscape'>
          value={options.landscape ? 'landscape' : 'portrait'}
          disabled={disabled}
          onChange={v => onChange({ landscape: v === 'landscape' })}
          options={[
            { id: 'portrait', label: ar ? 'عمودي' : 'Portrait' },
            { id: 'landscape', label: ar ? 'أفقي' : 'Landscape' },
          ]}
        />
      </Group>

      <Group title={ar ? 'الهوامش' : 'Margins'}>
        <Segment<MarginPreset>
          value={options.margin}
          disabled={disabled}
          onChange={v => onChange({ margin: v })}
          options={[
            { id: 'narrow', label: ar ? 'ضيقة' : 'Narrow' },
            { id: 'normal', label: ar ? 'عادية' : 'Normal' },
            { id: 'wide', label: ar ? 'عريضة' : 'Wide' },
          ]}
        />
      </Group>

      <Group title={ar ? 'اتجاه النص' : 'Text direction'}>
        <Segment<TextDirection>
          value={options.direction}
          disabled={disabled}
          onChange={v => onChange({ direction: v })}
          options={[
            { id: 'auto', label: ar ? 'تلقائي' : 'Auto' },
            { id: 'rtl', label: 'RTL' },
            { id: 'ltr', label: 'LTR' },
          ]}
        />
      </Group>

      <Group title={ar ? 'الجودة' : 'Quality'}>
        <Segment<Quality>
          value={options.quality}
          disabled={disabled}
          onChange={v => onChange({ quality: v })}
          options={[
            { id: 1, label: ar ? 'صغير' : 'Small' },
            { id: 2, label: ar ? 'متوازن' : 'Balanced' },
            { id: 3, label: ar ? 'حاد' : 'Sharp' },
          ]}
        />
        <p className="text-[9px] text-gray-500 leading-relaxed">
          {ar
            ? 'الجودة تؤثر على حجم الملف ووضوح النص. الملف الناتج صورة لكل صفحة، لذلك النص لا يمكن تحديده.'
            : 'Quality changes file size and text sharpness. Each page is stored as an image, so the text is not selectable.'}
        </p>
      </Group>
    </div>
  );
}
