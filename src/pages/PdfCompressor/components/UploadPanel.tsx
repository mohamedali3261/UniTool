import type { RefObject } from 'react';
import { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface Props {
  lang: 'ar' | 'en';
  loading: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDropFiles: (files: FileList) => void;
  compact?: boolean;
}

export function UploadPanel({ lang, loading, fileInputRef, onFiles, onDropFiles, compact }: Props) {
  const [over, setOver] = useState(false);
  const ar = lang === 'ar';
  return (
    <label
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) onDropFiles(e.dataTransfer.files); }}
      className={cn(
        'flex items-center justify-center gap-3 rounded-xl border-2 border-dashed cursor-pointer transition-colors',
        compact ? 'p-3' : 'flex-col p-8',
        over ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50',
      )}
    >
      <span className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
        {loading ? <Loader2 size={18} className="text-emerald-400 animate-spin" /> : <Upload size={18} className="text-emerald-400" />}
      </span>
      <span className={cn('text-xs text-gray-200 font-medium', compact ? '' : 'text-center')}>
        {ar ? 'أضف ملفات PDF (يمكن اختيار أكثر من ملف)' : 'Add PDF files (you can pick several)'}
      </span>
      <input ref={fileInputRef} type="file" multiple accept="application/pdf,.pdf" onChange={onFiles} className="hidden" />
    </label>
  );
}
