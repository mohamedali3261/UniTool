import { useState, useRef } from 'react';
import { FileText } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { MobileTab, PdfPage, ConvertOptions } from './types';
import { downloadBlob } from '../../utils/download';
import { extractPdfPages, generateDocxBlob, generatePlainTextBlob } from './utils/pdf';
import { MobileTabs } from './components/MobileTabs';
import { UploadPanel, type OutputFormat } from './components/UploadPanel';
import { PagesPreview } from './components/PagesPreview';

interface Props {
  t: any;
  lang: 'ar' | 'en';
}

const DEFAULT_OPTIONS: ConvertOptions = {
  direction: 'auto',
  fontSize: 11,
  pageHeadings: false,
  pageBreaks: false,
};

export function PdfToWord({ lang }: Props) {
  const ar = lang === 'ar';
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<ConvertOptions>(DEFAULT_OPTIONS);
  const [format, setFormat] = useState<OutputFormat>('docx');
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))) {
      setError(ar ? 'الرجاء اختيار ملف PDF' : 'Please select a PDF file');
      return;
    }
    setPdfFile(file);
    setLoading(true);
    setError(null);
    setPages([]);
    setResult(null);
    try {
      const extracted = await extractPdfPages(file);
      setPages(extracted);
      if (extracted.length > 0) setMobileTab('preview');
    } catch (err) {
      console.error(err);
      setError(ar ? 'تعذّر قراءة ملف PDF. قد يكون تالفًا أو محميًا بكلمة مرور.' : 'Could not read this PDF. It may be corrupted or password-protected.');
    } finally {
      setLoading(false);
    }
  };

  const convert = async () => {
    if (pages.length === 0) return;
    setGenerating(true);
    setError(null);
    try {
      const pageLabel = (n: number) => (ar ? `صفحة ${n}` : `Page ${n}`);
      const base = (pdfFile?.name ?? 'document').replace(/\.pdf$/i, '');
      const blob = format === 'docx'
        ? await generateDocxBlob(pages, options, pageLabel)
        : generatePlainTextBlob(pages, options, pageLabel);
      setResult({ blob, name: `${base}.${format}` });
      setMobileTab('export');
    } catch (err) {
      console.error(err);
      setError(ar ? 'فشل إنشاء الملف. حاول مرة أخرى.' : 'Could not create the file. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const download = () => {
    if (result) downloadBlob(result.blob, result.name);
  };

  const removeFile = () => {
    setPdfFile(null);
    setPages([]);
    setResult(null);
    setError(null);
    setMobileTab('upload');
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-emerald-600 flex items-center justify-center shadow-lg shadow-blue-500/20 sm:w-8 sm:h-8">
          <FileText size={14} className="text-white" />
        </div>
        <div>
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'PDF إلى Word' : 'PDF to Word'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px]">{ar ? 'تحويل ملف PDF إلى مستند Word أو نص' : 'Convert PDF files to Word or plain text'}</p>
        </div>
      </div>

      {pdfFile && <MobileTabs lang={lang} mobileTab={mobileTab} onChange={setMobileTab} />}

      <div className="flex flex-1 overflow-hidden">
        <aside className={cn(
          'w-full sm:w-80 max-h-[55vh] sm:max-h-none bg-[#14171C] border-e border-[#2D3139] flex flex-col shrink-0 overflow-y-auto settings-scroll',
          mobileTab === 'upload' ? 'flex' : 'hidden sm:flex',
        )}>
          <UploadPanel
            lang={lang}
            pdfFile={pdfFile}
            pages={pages}
            generating={generating}
            error={error}
            fileInputRef={fileInputRef}
            options={options}
            format={format}
            onOptionsChange={setOptions}
            onFormatChange={setFormat}
            onFileUpload={handleFileUpload}
            onGenerate={convert}
            onRemove={removeFile}
          />
        </aside>

        <main className={cn(
          'flex-1 flex flex-col min-h-0 overflow-hidden',
          mobileTab === 'preview' || mobileTab === 'export' ? 'flex' : 'hidden sm:flex',
        )}>
          <PagesPreview
            lang={lang}
            pages={pages}
            loading={loading}
            resultBlob={result?.blob ?? null}
            resultName={result?.name ?? null}
            onDownload={download}
          />
        </main>
      </div>
    </div>
  );
}
