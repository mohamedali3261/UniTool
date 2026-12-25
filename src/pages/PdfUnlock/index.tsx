import { useState, useRef } from 'react';
import { Unlock, Upload, Loader2, Trash2, Eye, EyeOff, Download, KeyRound, ShieldOff, FileCheck2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { downloadBlob } from '../../utils/download';
import type { PdfUnlockProps, UnlockFile } from './types';
import { readPdfFile, inspectPdf, unlockPdf, WrongPasswordError, type Inspection } from './utils';

export function PdfUnlock({ lang }: PdfUnlockProps) {
  const ar = lang === 'ar';
  const [file, setFile] = useState<UnlockFile | null>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFile = async (f: File) => {
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) {
      setError(ar ? 'اختر ملف PDF فقط' : 'Please choose a PDF file');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setPassword('');
    try {
      const loaded = await readPdfFile(f);
      setFile(loaded);
      setInspection(await inspectPdf(loaded.data));
    } catch {
      setError(ar ? 'تعذّر قراءة الملف. قد يكون تالفًا.' : 'Could not read this file. It may be corrupted.');
    } finally {
      setLoading(false);
    }
  };

  const unlock = async (pw: string) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const out = await unlockPdf(file.data, pw);
      setResult(out);
    } catch (err) {
      setError(err instanceof WrongPasswordError
        ? (ar ? 'كلمة المرور غير صحيحة. تحقق منها وحاول مرة أخرى.' : 'Wrong password. Check it and try again.')
        : (ar ? 'تعذّر فتح الملف.' : 'Could not unlock the file.'));
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (result && file) downloadBlob(new Blob([result.bytes], { type: 'application/pdf' }), `${file.name}_unlocked.pdf`);
  };

  const reset = () => { setFile(null); setInspection(null); setResult(null); setError(null); setPassword(''); };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Unlock size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'فتح PDF' : 'PDF Unlock'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'افتح ملف محمي بكلمة مرور، أو أزل قيود الطباعة والنسخ' : 'Open a password-protected file, or remove printing and copying limits'}
          </p>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        <main className="flex-1 min-w-0 overflow-y-auto settings-scroll p-3 sm:p-5 space-y-4">
          {!file ? (
            <label
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) void loadFile(f); }}
              className={cn('flex flex-col items-center justify-center gap-3 p-10 rounded-xl border-2 border-dashed cursor-pointer transition-colors',
                dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#2D3139] bg-[#0F1115] hover:border-emerald-500/50')}
            >
              <span className="w-12 h-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                {loading ? <Loader2 size={18} className="text-emerald-300 animate-spin" /> : <Upload size={18} className="text-emerald-300" />}
              </span>
              <span className="text-xs text-gray-200 font-medium text-center">{ar ? 'اسحب ملف PDF المحمي هنا أو اضغط للاختيار' : 'Drop a protected PDF here or click to choose'}</span>
              <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadFile(f); }} />
            </label>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#14171C] border border-[#2D3139]">
              <span className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-300 text-[9px] font-bold font-mono flex items-center justify-center shrink-0">PDF</span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-white font-medium truncate" dir="ltr">{file.name}.pdf</p>
                <p className="text-[9px] font-mono text-gray-500">
                  {inspection?.kind === 'open' ? `${inspection.pages} ${ar ? 'صفحة' : 'pages'}` : (ar ? 'محمي بكلمة مرور' : 'Password protected')}
                </p>
              </div>
              <button type="button" onClick={reset} aria-label={ar ? 'إزالة' : 'Remove'} className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></button>
            </div>
          )}

          {inspection?.kind === 'open' && !result && (
            <section className="rounded-xl bg-[#14171C] border border-[#2D3139] p-4 space-y-3">
              {inspection.restricted ? (
                <>
                  <p className="flex items-center gap-2 text-xs font-semibold text-amber-300"><ShieldOff size={14} />{ar ? 'الملف يفتح بدون كلمة مرور، لكن عليه قيود' : 'Opens without a password, but has restrictions'}</p>
                  <p className="text-[10px] text-gray-400 leading-relaxed">{ar ? 'يمكنك إزالة القيود (الطباعة والنسخ والتعديل) وتنزيل نسخة بلا قيود.' : 'You can remove the restrictions (printing, copying, editing) and download an unrestricted copy.'}</p>
                </>
              ) : (
                <>
                  <p className="flex items-center gap-2 text-xs font-semibold text-emerald-300"><FileCheck2 size={14} />{ar ? 'هذا الملف غير محمي' : 'This file is not protected'}</p>
                  <p className="text-[10px] text-gray-400">{ar ? 'لا يحتاج إلى فتح. يمكنك تنزيل نسخة منه إذا أردت.' : 'It does not need unlocking. You can still download a copy.'}</p>
                </>
              )}
              <button type="button" onClick={() => unlock('')} disabled={busy}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold">
                {busy ? <Loader2 size={13} className="animate-spin" /> : <Unlock size={13} />}
                {ar ? 'إنشاء نسخة بلا قيود' : 'Create an unrestricted copy'}
              </button>
            </section>
          )}

          {inspection?.kind === 'password' && !result && (
            <section className="rounded-xl bg-[#14171C] border border-[#2D3139] p-4 space-y-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-gray-200"><KeyRound size={14} className="text-emerald-300" />{ar ? 'أدخل كلمة مرور الفتح' : 'Enter the open password'}</p>
              <form onSubmit={e => { e.preventDefault(); if (password) void unlock(password); }} className="space-y-3">
                <div className="flex items-center gap-1 bg-[#0F1115] border border-[#2D3139] rounded-lg px-2 focus-within:border-emerald-500/60">
                  <input type={showPw ? 'text' : 'password'} value={password} dir="ltr" autoComplete="off" autoFocus
                    onChange={e => setPassword(e.target.value)} placeholder={ar ? 'كلمة المرور' : 'Password'}
                    className="flex-1 min-w-0 bg-transparent py-2.5 text-xs font-mono text-white focus:outline-none" />
                  <button type="button" onClick={() => setShowPw(s => !s)} aria-label={ar ? 'إظهار' : 'Show'} className="p-1 text-gray-500 hover:text-gray-200">
                    {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
                <button type="submit" disabled={!password || busy}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold">
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <Unlock size={13} />}
                  {ar ? 'فتح الملف' : 'Unlock file'}
                </button>
              </form>
              <p className="text-[9px] text-gray-500">{ar ? 'لا نحفظ كلمة المرور ولا نرسلها لأي مكان. كل شيء يحدث في متصفحك.' : 'We do not store or send the password. Everything happens in your browser.'}</p>
            </section>
          )}

          {error && <div role="alert" style={{ color: "var(--tools-ink, #7f1d1d)" }} className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/40 text-[10px] font-semibold">{error}</div>}
        </main>

        <aside className="w-full lg:w-80 shrink-0 bg-[#14171C] border-t lg:border-t-0 lg:border-s border-[#2D3139] overflow-y-auto settings-scroll p-4 space-y-4">
          {result ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-3">
              <p className="text-[11px] font-semibold text-emerald-300">{ar ? 'تم فتح الملف' : 'File unlocked'}</p>
              <p className="text-[9px] font-mono text-gray-400" dir="ltr">{file?.name}_unlocked.pdf · {result.pages} {ar ? 'صفحة' : 'pages'}</p>
              <p className="text-[9px] text-gray-500">{ar ? 'النسخة الجديدة تفتح بدون كلمة مرور.' : 'The new copy opens without a password.'}</p>
              <button type="button" onClick={download} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold">
                <Download size={12} />{ar ? 'تحميل' : 'Download'}
              </button>
            </div>
          ) : (
            <p className="text-[10px] text-gray-500 leading-relaxed">
              {ar ? 'بعد فتح الملف ستظهر هنا نسخة جديدة جاهزة للتحميل. الملف الأصلي لا يتغير.' : 'After unlocking, a new copy appears here, ready to download. The original file is not changed.'}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
