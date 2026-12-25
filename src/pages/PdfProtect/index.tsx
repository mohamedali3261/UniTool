import { useState, useRef } from 'react';
import { Lock, Upload, Loader2, Trash2, Eye, EyeOff, RefreshCw, ShieldCheck, Download, Copy, Check } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { PdfProtectProps } from './types';
import {
  readPdfFile, encryptPdf, requiresPassword, protectedDownload, generatePassword, passwordStrength,
  DEFAULT_PERMISSIONS, type ProtectFile, type Permissions,
} from './utils';

const PERMISSION_ROWS: { id: keyof Permissions; en: string; ar: string }[] = [
  { id: 'printing', en: 'Allow printing', ar: 'السماح بالطباعة' },
  { id: 'copying', en: 'Allow copying text', ar: 'السماح بنسخ النص' },
  { id: 'annotating', en: 'Allow comments and notes', ar: 'السماح بالتعليقات والملاحظات' },
  { id: 'modifying', en: 'Allow editing', ar: 'السماح بالتعديل' },
];

export function PdfProtect({ lang }: PdfProtectProps) {
  const ar = lang === 'ar';
  const [file, setFile] = useState<ProtectFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [userPw, setUserPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [separateOwner, setSeparateOwner] = useState(false);
  const [ownerPw, setOwnerPw] = useState('');
  const [permissions, setPermissions] = useState<Permissions>(DEFAULT_PERMISSIONS);
  const [result, setResult] = useState<{ bytes: Uint8Array; verified: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const strength = passwordStrength(userPw);
  const strengthLabel = [ar ? 'ضعيفة جدًا' : 'Very weak', ar ? 'ضعيفة' : 'Weak', ar ? 'متوسطة' : 'Fair', ar ? 'جيدة' : 'Good', ar ? 'قوية' : 'Strong'][strength];

  const loadFile = async (f: File) => {
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) {
      setError(ar ? 'اختر ملف PDF فقط' : 'Please choose a PDF file');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const loaded = await readPdfFile(f);
      setFile(loaded);
    } catch {
      setError(ar ? 'تعذّر فتح الملف. إذا كان محميًا بالفعل فاستخدم أداة فتح PDF أولًا.' : 'Could not open this file. If it is already protected, use the Unlock tool first.');
    } finally {
      setLoading(false);
    }
  };

  const generate = () => {
    const pw = generatePassword(16);
    setUserPw(pw);
    setConfirmPw(pw);
    setShowPw(true);
    setResult(null);
  };

  const copyPw = async () => {
    try {
      await navigator.clipboard.writeText(userPw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError(ar ? 'تعذّر النسخ. انسخ الكلمة يدويًا.' : 'Could not copy. Please copy the password manually.');
    }
  };

  const validation = (): string | null => {
    if (!userPw) return ar ? 'أدخل كلمة مرور لفتح الملف' : 'Enter a password to open the file';
    if (userPw.length < 6) return ar ? 'كلمة المرور 6 أحرف على الأقل' : 'The password must be at least 6 characters';
    if (userPw !== confirmPw) return ar ? 'كلمتا المرور غير متطابقتين' : 'The passwords do not match';
    if (separateOwner && ownerPw && ownerPw === userPw) return ar ? 'كلمة مرور المالك يجب أن تختلف عن كلمة الفتح' : 'The owner password must differ from the open password';
    return null;
  };

  const protect = async () => {
    if (!file) return;
    const problem = validation();
    if (problem) { setError(problem); return; }
    setBusy(true);
    setError(null);
    try {
      const bytes = await encryptPdf(file.data, {
        userPassword: userPw,
        ownerPassword: separateOwner ? ownerPw : '',
        permissions,
      });
      const verified = await requiresPassword(bytes);
      setResult({ bytes, verified });
    } catch (err: any) {
      setError(err?.message === 'already-encrypted'
        ? (ar ? 'هذا الملف محمي بالفعل. افتحه أولًا من أداة فتح PDF.' : 'This file is already protected. Unlock it first with the Unlock tool.')
        : (ar ? 'تعذّر تشفير الملف. جرّب مرة أخرى.' : 'Could not encrypt the file. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setFile(null); setResult(null); setError(null); setUserPw(''); setConfirmPw(''); setOwnerPw(''); };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-2 border-b border-white/[0.06] bg-[#0F1115]/50 shrink-0 sm:px-4 sm:py-3">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Lock size={15} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-bold text-white sm:text-sm">{ar ? 'حماية PDF' : 'PDF Protect'}</h1>
          <p className="text-[8px] text-gray-500 font-mono sm:text-[9px] truncate">
            {ar ? 'تشفير AES-256 بكلمة مرور، مع تحكم في الطباعة والنسخ والتعديل' : 'AES-256 encryption with a password, plus control over printing, copying and editing'}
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
              <span className="text-xs text-gray-200 font-medium text-center">{ar ? 'اسحب ملف PDF هنا أو اضغط للاختيار' : 'Drop a PDF here or click to choose'}</span>
              <input ref={fileInputRef} type="file" accept="application/pdf,.pdf" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadFile(f); }} />
            </label>
          ) : (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#14171C] border border-[#2D3139]">
                <span className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-300 text-[9px] font-bold font-mono flex items-center justify-center shrink-0">PDF</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-white font-medium truncate" dir="ltr">{file.name}.pdf</p>
                  <p className="text-[9px] font-mono text-gray-500">{file.pageCount} {ar ? 'صفحة' : 'pages'}</p>
                </div>
                <button type="button" onClick={reset} aria-label={ar ? 'إزالة' : 'Remove'} className="p-1.5 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></button>
              </div>

              <section className="rounded-xl bg-[#14171C] border border-[#2D3139] p-4 space-y-3">
                <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{ar ? 'ماذا يحدث عند التشفير' : 'What encryption does'}</h3>
                <ul className="space-y-2 text-[10px] text-gray-300">
                  <li className="flex gap-2"><ShieldCheck size={13} className="text-emerald-400 shrink-0 mt-0.5" />{ar ? 'الملف مشفر بـ AES-256 ولا يُفتح إلا بكلمة المرور.' : 'The file is encrypted with AES-256 and cannot be opened without the password.'}</li>
                  <li className="flex gap-2"><ShieldCheck size={13} className="text-emerald-400 shrink-0 mt-0.5" />{ar ? 'نتحقق بعد التشفير أن الملف يطلب كلمة المرور فعلًا.' : 'After encrypting, we check that the file really asks for a password.'}</li>
                  <li className="flex gap-2"><ShieldCheck size={13} className="text-emerald-400 shrink-0 mt-0.5" />{ar ? 'الملف لا يغادر متصفحك.' : 'The file never leaves your browser.'}</li>
                </ul>
              </section>

              <section className="rounded-xl bg-[#14171C] border border-[#2D3139] p-4 space-y-3">
                <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{ar ? 'الصلاحيات بعد فتح الملف' : 'Permissions after opening'}</h3>
                {PERMISSION_ROWS.map(row => (
                  <label key={row.id} className="flex items-center justify-between text-[10px] text-gray-300">
                    {ar ? row.ar : row.en}
                    <input type="checkbox" className="accent-emerald-500" checked={permissions[row.id]}
                      onChange={e => { setPermissions(p => ({ ...p, [row.id]: e.target.checked })); setResult(null); }} />
                  </label>
                ))}
                <p className="text-[9px] text-gray-500">{ar ? 'ملاحظة: بعض القارئات تتجاهل قيود الصلاحيات، لكن كلمة الفتح تبقى مطلوبة.' : 'Note: some readers ignore permission limits, but the open password is always required.'}</p>
              </section>
            </>
          )}
        </main>

        <aside className="w-full lg:w-80 shrink-0 bg-[#14171C] border-t lg:border-t-0 lg:border-s border-[#2D3139] overflow-y-auto settings-scroll p-4 space-y-5">
          <section className="space-y-3">
            <h3 className="text-[9px] font-mono uppercase tracking-wider text-gray-500">{ar ? 'كلمة مرور الفتح' : 'Open password'}</h3>
            <div className="flex items-center gap-1 bg-[#0F1115] border border-[#2D3139] rounded-lg px-2">
              <input type={showPw ? 'text' : 'password'} value={userPw} dir="ltr" disabled={!file || busy}
                onChange={e => { setUserPw(e.target.value); setResult(null); }}
                placeholder={ar ? 'كلمة المرور' : 'Password'} autoComplete="new-password"
                className="flex-1 min-w-0 bg-transparent py-2 text-xs font-mono text-white focus:outline-none disabled:opacity-50" />
              <button type="button" onClick={() => setShowPw(s => !s)} aria-label={ar ? 'إظهار' : 'Show'} className="p-1 text-gray-500 hover:text-gray-200">
                {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
              <button type="button" onClick={copyPw} disabled={!userPw} aria-label={ar ? 'نسخ' : 'Copy'} className="p-1 text-gray-500 hover:text-gray-200 disabled:opacity-30">
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            </div>
            <div className="space-y-1">
              <div className="grid grid-cols-4 gap-1">
                {[0, 1, 2, 3].map(i => (
                  <span key={i} className={cn('h-1 rounded-full', userPw && i < strength ? 'bg-emerald-500' : 'bg-white/10')} />
                ))}
              </div>
              <p className="text-[9px] text-gray-500">{userPw ? strengthLabel : (ar ? 'استخدم 12 حرفًا أو أكثر مع أرقام' : 'Use 12+ characters with numbers')}</p>
            </div>
            <button type="button" onClick={generate} disabled={!file || busy}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10 disabled:opacity-40 text-[10px] font-semibold">
              <RefreshCw size={11} />{ar ? 'توليد كلمة مرور قوية' : 'Generate a strong password'}
            </button>
            <input type={showPw ? 'text' : 'password'} value={confirmPw} dir="ltr" disabled={!file || busy}
              onChange={e => { setConfirmPw(e.target.value); setResult(null); }}
              placeholder={ar ? 'أعد كتابة كلمة المرور' : 'Repeat the password'} autoComplete="new-password"
              className="w-full bg-[#0F1115] border border-[#2D3139] rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-gray-600 focus:outline-none disabled:opacity-50" />
          </section>

          <section className="space-y-2">
            <label className="flex items-center justify-between text-[10px] text-gray-300">
              {ar ? 'كلمة مرور منفصلة للمالك' : 'Separate owner password'}
              <input type="checkbox" className="accent-emerald-500" checked={separateOwner} onChange={e => setSeparateOwner(e.target.checked)} disabled={!file || busy} />
            </label>
            {separateOwner && (
              <input type="password" value={ownerPw} dir="ltr" onChange={e => setOwnerPw(e.target.value)}
                placeholder={ar ? 'كلمة مرور المالك (تتحكم في الصلاحيات)' : 'Owner password (controls permissions)'} autoComplete="new-password"
                className="w-full bg-[#0F1115] border border-[#2D3139] rounded-lg px-3 py-2 text-xs font-mono text-white placeholder:text-gray-600 focus:outline-none" />
            )}
          </section>

          <button type="button" onClick={protect} disabled={!file || busy || !userPw}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 disabled:from-gray-800 disabled:to-gray-800 disabled:text-gray-500 text-white text-xs font-bold uppercase tracking-wider disabled:cursor-not-allowed">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
            {ar ? 'تشفير الملف' : 'Encrypt file'}
          </button>

          {error && <div role="alert" className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[10px] text-red-300">{error}</div>}

          {result && file && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck size={13} />
                {result.verified ? (ar ? 'تم التشفير والتحقق منه' : 'Encrypted and verified') : (ar ? 'تم التشفير' : 'Encrypted')}
              </p>
              <p className="text-[9px] text-gray-400 leading-relaxed">
                {ar ? 'احفظ كلمة المرور في مكان آمن. لا يمكن استعادتها إذا فُقدت.' : 'Store the password safely. It cannot be recovered if lost.'}
              </p>
              <button type="button" onClick={() => protectedDownload(result.bytes, file.name)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold">
                <Download size={12} />{ar ? 'تحميل الملف المشفر' : 'Download encrypted file'}
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
