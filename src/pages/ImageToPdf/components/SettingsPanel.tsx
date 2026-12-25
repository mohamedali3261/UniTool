import { Download, Loader2, Eye, Palette, Settings2, FileCog, LayoutGrid } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { estimatePdfMb, formatBytes } from '../utils/pdf';
import { PDF_PRESETS, type PresetId } from '../utils/presets';
import type { PdfSettings } from '../types';
import type { LucideIcon } from 'lucide-react';

interface Props {
  lang: 'ar' | 'en';
  settings: PdfSettings;
  onChange: (patch: Partial<PdfSettings>) => void;
  presetId: PresetId | null;
  onPreset: (id: PresetId) => void;
  imageCount: number;
  totalBytes: number;
  lastOutputBytes: number | null;
  generating: boolean;
  progress: number;
  onDownload: () => void;
  onPreview: () => void;
}

const inputCls = 'w-full bg-[#14171C] border border-[#2D3139] rounded-lg px-3 py-2 text-xs text-white placeholder:text-gray-600 focus:border-emerald-500/60 outline-none transition-colors';

function Section({ step, title, icon: Icon, children }: { step: number; title: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="bg-[#0F1115] border border-[#2D3139] rounded-xl p-4 space-y-3">
      <h3 className="text-xs font-semibold text-gray-100 flex items-center gap-2">
        <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 text-[10px] font-mono flex items-center justify-center">{step}</span>
        <Icon size={13} className="text-emerald-500" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-medium text-gray-400 mb-1.5">{children}</p>;
}

function Segmented<T extends string | number>({
  options, value, onChange, columns,
}: {
  options: { value: T; label: string; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}>
      {options.map(o => (
        <button
          key={String(o.value)}
          type="button"
          title={o.title}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 rounded-lg border text-[11px] font-semibold transition-all',
            value === o.value
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-[#14171C] border-[#2D3139] text-gray-400 hover:text-gray-200 hover:border-gray-500',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 py-1.5"
    >
      <span className="text-[11px] text-gray-300 text-start">{label}</span>
      <span className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald-600' : 'bg-[#2D3139]')}>
        <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', checked ? 'start-[18px]' : 'start-0.5')} />
      </span>
    </button>
  );
}

export function SettingsPanel({
  lang, settings, onChange, presetId, onPreset, imageCount, totalBytes, lastOutputBytes,
  generating, progress, onDownload, onPreview,
}: Props) {
  const ar = lang === 'ar';
  const {
    pageSize, orientation, fitMode, margin, imagesPerPage,
    quality, imageFormat, grayscale, bgColor, showPageNumbers, fileName, pdfTitle, pdfAuthor,
  } = settings;
  const pages = Math.ceil(imageCount / imagesPerPage);
  const canExport = imageCount > 0 && !generating;

  return (
    <div className="p-4 space-y-3">
      <section className="space-y-2">
        <h3 className="text-xs font-semibold text-gray-100">{ar ? 'ابدأ بقالب جاهز' : 'Start from a preset'}</h3>
        <div className="grid grid-cols-2 gap-2">
          {PDF_PRESETS.map(p => {
            const Icon = p.icon;
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onPreset(p.id)}
                aria-pressed={active}
                className={cn(
                  'text-start p-2.5 rounded-lg border transition-all',
                  active ? 'bg-emerald-600/15 border-emerald-500/50' : 'bg-[#0F1115] border-[#2D3139] hover:border-gray-500',
                )}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-100">
                  <Icon size={13} className={active ? 'text-emerald-400' : 'text-gray-500'} />
                  {ar ? p.labelAr : p.labelEn}
                </span>
                <span className="block text-[10px] text-gray-500 mt-0.5 leading-snug">{ar ? p.descAr : p.descEn}</span>
              </button>
            );
          })}
        </div>
      </section>

      <Section step={1} title={ar ? 'الصفحة والتخطيط' : 'Page & layout'} icon={Settings2}>
        <div>
          <Label>{ar ? 'حجم الصفحة' : 'Page size'}</Label>
          <Segmented
            columns={3}
            value={pageSize}
            onChange={v => onChange({ pageSize: v })}
            options={[
              { value: 'fit', label: ar ? 'تلقائي' : 'Auto', title: ar ? 'كل صفحة بمقاس صورتها' : 'Each page matches its image' },
              { value: 'a5', label: 'A5' },
              { value: 'a4', label: 'A4' },
              { value: 'a3', label: 'A3' },
              { value: 'letter', label: 'Letter' },
              { value: 'legal', label: 'Legal' },
            ]}
          />
        </div>

        {pageSize !== 'fit' && (
          <div>
            <Label>{ar ? 'اتجاه الصفحة' : 'Orientation'}</Label>
            <Segmented
              value={orientation}
              onChange={v => onChange({ orientation: v })}
              options={[
                { value: 'auto', label: ar ? 'تلقائي' : 'Auto' },
                { value: 'portrait', label: ar ? 'طولي' : 'Portrait' },
                { value: 'landscape', label: ar ? 'عرضي' : 'Landscape' },
              ]}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>{ar ? 'طريقة الملاءمة' : 'Image fit'}</Label>
            <Segmented
              value={fitMode}
              onChange={v => onChange({ fitMode: v })}
              options={[
                { value: 'contain', label: ar ? 'كاملة' : 'Contain', title: ar ? 'تظهر الصورة كاملة' : 'Show the whole image' },
                { value: 'cover', label: ar ? 'ملء' : 'Fill', title: ar ? 'تملأ الخلية وقد تُقص أطرافها' : 'Fill the cell, edges may be cropped' },
                { value: 'stretch', label: ar ? 'تمدد' : 'Stretch', title: ar ? 'تُمدد لتملأ الخلية' : 'Stretch to fill the cell' },
              ]}
            />
          </div>
          <div>
            <Label>{ar ? 'صور في الصفحة' : 'Images per page'}</Label>
            <Segmented
              value={imagesPerPage}
              onChange={v => onChange({ imagesPerPage: v })}
              options={[
                { value: 1, label: '1' },
                { value: 2, label: '2' },
                { value: 4, label: '4' },
              ]}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-1.5">
            <span className="text-[11px] font-medium text-gray-400">{ar ? 'الهامش' : 'Margin'}</span>
            <span className="text-[11px] font-mono text-gray-300">{margin} px</span>
          </div>
          <input type="range" min={0} max={100} step={2} value={margin} aria-label={ar ? 'الهامش' : 'Margin'}
            onChange={e => onChange({ margin: +e.target.value })} className="w-full accent-emerald-500" />
        </div>
      </Section>

      <Section step={2} title={ar ? 'الجودة والمظهر' : 'Quality & look'} icon={Palette}>
        <div>
          <div className="flex justify-between mb-1.5">
            <span className="text-[11px] font-medium text-gray-400">{ar ? 'جودة الصور' : 'Image quality'}</span>
            <span className="text-[11px] font-mono text-gray-300">{Math.round(quality * 100)}%</span>
          </div>
          <input type="range" min={0.3} max={1} step={0.02} value={quality} aria-label={ar ? 'جودة الصور' : 'Image quality'}
            onChange={e => onChange({ quality: +e.target.value })} className="w-full accent-emerald-500" />
          <div className="flex justify-between text-[10px] text-gray-600 mt-0.5">
            <span>{ar ? 'حجم أصغر' : 'Smaller file'}</span><span>{ar ? 'جودة أعلى' : 'Better quality'}</span>
          </div>
        </div>

        <div>
          <Label>{ar ? 'صيغة الصور' : 'Image format'}</Label>
          <Segmented
            value={imageFormat}
            onChange={v => onChange({ imageFormat: v })}
            options={[
              { value: 'auto', label: ar ? 'تلقائي' : 'Auto', title: ar ? 'PNG للصور الشفافة عالية الجودة' : 'PNG for high-quality PNG sources' },
              { value: 'jpeg', label: 'JPEG', title: ar ? 'أصغر حجمًا للصور الفوتوغرافية' : 'Smaller for photos' },
              { value: 'png', label: 'PNG', title: ar ? 'بدون فقدان جودة' : 'Lossless' },
            ]}
          />
        </div>

        <div>
          <Label>{ar ? 'لون الخلفية' : 'Background'}</Label>
          <div className="flex items-center gap-2">
            <input type="color" value={bgColor} aria-label={ar ? 'لون الخلفية' : 'Background color'}
              onChange={e => onChange({ bgColor: e.target.value })}
              className="w-9 h-9 rounded-lg cursor-pointer bg-transparent border border-[#2D3139] p-0.5" />
            <span className="text-[11px] font-mono text-gray-400">{bgColor}</span>
            <div className="flex gap-1.5 ms-auto">
              {['#ffffff', '#000000', '#f3f4f6', '#fef3c7'].map(c => (
                <button key={c} type="button" onClick={() => onChange({ bgColor: c })} aria-label={c}
                  className={cn('w-6 h-6 rounded-full border', bgColor === c ? 'border-emerald-500 ring-2 ring-emerald-500/40' : 'border-gray-600')}
                  style={{ background: c }} />
              ))}
            </div>
          </div>
        </div>

        <div className="pt-1 border-t border-[#2D3139]">
          <Toggle checked={grayscale} onChange={v => onChange({ grayscale: v })} label={ar ? 'تحويل إلى أبيض وأسود' : 'Convert to black & white'} />
          <Toggle checked={showPageNumbers} onChange={v => onChange({ showPageNumbers: v })} label={ar ? 'إضافة أرقام الصفحات' : 'Add page numbers'} />
        </div>
      </Section>

      <Section step={3} title={ar ? 'اسم الملف والبيانات' : 'File & details'} icon={FileCog}>
        <div className="relative">
          <input value={fileName} onChange={e => onChange({ fileName: e.target.value })} placeholder={ar ? 'اسم الملف' : 'File name'}
            aria-label={ar ? 'اسم الملف' : 'File name'} className={cn(inputCls, 'pe-12')} />
          <span className="absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-gray-600 pointer-events-none">.pdf</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input value={pdfTitle} onChange={e => onChange({ pdfTitle: e.target.value })} placeholder={ar ? 'عنوان المستند' : 'Document title'}
            aria-label={ar ? 'عنوان المستند' : 'Document title'} className={inputCls} />
          <input value={pdfAuthor} onChange={e => onChange({ pdfAuthor: e.target.value })} placeholder={ar ? 'المؤلف' : 'Author'}
            aria-label={ar ? 'المؤلف' : 'Author'} className={inputCls} />
        </div>
      </Section>

      <section className="bg-[#0F1115] border border-[#2D3139] rounded-xl p-4">
        <h3 className="text-xs font-semibold text-gray-100 mb-3 flex items-center gap-2">
          <LayoutGrid size={13} className="text-emerald-500" />{ar ? 'ملخص الملف' : 'Summary'}
        </h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
          <dt className="text-gray-500">{ar ? 'الصور' : 'Images'}</dt>
          <dd className="text-white font-mono text-end">{imageCount}</dd>
          <dt className="text-gray-500">{ar ? 'عدد الصفحات' : 'Pages'}</dt>
          <dd className="text-white font-mono text-end">{pages}</dd>
          <dt className="text-gray-500">{ar ? 'الحجم الأصلي' : 'Original size'}</dt>
          <dd className="text-gray-300 font-mono text-end">{formatBytes(totalBytes)}</dd>
          <dt className="text-gray-500">{ar ? 'تقدير الـ PDF' : 'Estimated PDF'}</dt>
          <dd className="text-emerald-400 font-mono text-end">~{estimatePdfMb(imageCount, imageFormat, quality).toFixed(1)} MB</dd>
          {lastOutputBytes !== null && (
            <>
              <dt className="text-gray-500">{ar ? 'آخر ملف مُصدَّر' : 'Last export'}</dt>
              <dd className="text-emerald-300 font-mono text-end">{formatBytes(lastOutputBytes)}</dd>
            </>
          )}
        </dl>
      </section>

      {generating && (
        <div className="bg-[#0F1115] border border-emerald-500/30 rounded-xl p-4" role="status">
          <div className="flex justify-between text-[11px] text-emerald-300 mb-2">
            <span>{ar ? 'جاري إنشاء الملف...' : 'Building your PDF...'}</span>
            <span className="font-mono">{progress}%</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 px-4 py-3 bg-[#14171C]/95 backdrop-blur border-t border-[#2D3139] flex gap-2">
        <button
          type="button"
          onClick={onDownload}
          disabled={!canExport}
          title={ar ? 'اختصار: Ctrl+Enter' : 'Shortcut: Ctrl+Enter'}
          className={cn(
            'flex-1 h-11 flex items-center justify-center gap-2 text-xs font-bold rounded-lg transition-all',
            canExport ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-500/20' : 'bg-[#2D3139] text-gray-500 cursor-not-allowed',
          )}
        >
          {generating ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {generating ? `${progress}%` : (ar ? 'تحميل PDF' : 'Download PDF')}
        </button>
        <button
          type="button"
          onClick={onPreview}
          disabled={!canExport}
          title={ar ? 'معاينة في تبويب جديد' : 'Preview in a new tab'}
          aria-label={ar ? 'معاينة' : 'Preview'}
          className="h-11 px-4 rounded-lg border border-[#2D3139] bg-[#0F1115] text-gray-300 hover:border-emerald-500/50 hover:text-white transition-all disabled:opacity-40"
        >
          <Eye size={15} />
        </button>
      </div>
    </div>
  );
}
