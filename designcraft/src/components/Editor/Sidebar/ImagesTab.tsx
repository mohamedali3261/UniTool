import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  Sparkles,
  Trash2,
  Smartphone,
  Search
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';
import type { ImageSource } from '../../../utils/imagePreparation';

const MAX_RECENT_UPLOADS = 8;

interface ImagesTabProps {
  onAddImage: (source: ImageSource) => Promise<string | undefined>;
  onOpenPexelsModal?: () => void;
  onAddMobileMockup?: () => void;
}

export const ImagesTab: React.FC<ImagesTabProps> = ({
  onAddImage,
  onOpenPexelsModal,
  onAddMobileMockup
}) => {
  const { t, lang } = useDcLang();
  const isAr = lang === 'ar';
  const [uploadedImages, setUploadedImages] = useState<Array<{ id: string; src: string }>>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  const processingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || processingRef.current) return;
    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith('image/') || /\.(?:png|jpe?g|webp|gif|svg|bmp)$/i.test(file.name),
    );
    if (imageFiles.length === 0) return;

    processingRef.current = true;
    setIsProcessing(true);
    setUploadError(false);
    try {
      // Process files one at a time to avoid several full-size image decodes competing for memory.
      for (const file of imageFiles) {
        try {
          const src = await onAddImage(file);
          if (src) {
            setUploadedImages((prev) => [{ id: `${Date.now()}-${Math.random()}`, src }, ...prev].slice(0, MAX_RECENT_UPLOADS));
          } else {
            setUploadError(true);
          }
        } catch {
          setUploadError(true);
        }
      }
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  const addStoredImage = async (src: string) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);
    setUploadError(false);
    try {
      if (!await onAddImage(src)) setUploadError(true);
    } catch {
      setUploadError(true);
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    void addFiles(e.target.files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="dc-scrollbar-right flex h-full min-h-0 flex-col space-y-4 overflow-y-auto overflow-x-hidden overscroll-contain pr-0.5">
      {/* Header */}
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-[#85ccac]" />
          <span>{t.imagesLibrary}</span>
        </h3>
        <p className="text-[11px] text-slate-400">
          {t.imagesDesc}
        </p>
      </div>

      {/* 1. Main Primary Button: Open Full Photo Library Modal */}
      {onOpenPexelsModal && (
        <button
          type="button"
          onClick={onOpenPexelsModal}
          disabled={isProcessing}
          className="group w-full p-4 rounded-2xl bg-[#24795e] hover:bg-[#1d634b] text-white font-bold shadow-lg hover:shadow-black/20 transition flex flex-col items-center justify-center gap-2 text-center border border-[#438c6f] disabled:cursor-wait disabled:opacity-60"
        >
          <div className="w-10 h-10 rounded-xl bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition">
            <Search className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-black flex items-center justify-center gap-1.5">
              <span>{t.imagesLibrary}</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
            </div>
            <div className="text-[10px] text-white/85 font-normal mt-0.5">
              {t.imagesClickToAdd}
            </div>
          </div>
        </button>
      )}

      {/* 2. Mobile Phone Mockup Button */}
      {onAddMobileMockup && (
        <button
          type="button"
          onClick={onAddMobileMockup}
          className="w-full p-3 rounded-xl bg-[#202020] hover:bg-[#2a2a2a] border border-[#383838] hover:border-[#438c6f] text-slate-200 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm"
        >
          <Smartphone className="w-4 h-4 text-[#85ccac]" />
          <span>{t.imagesPhoneMockup}</span>
        </button>
      )}

      {/* 3. Upload Box */}
      <div
        role="button"
        tabIndex={0}
        aria-label={t.imagesUpload}
        aria-disabled={isProcessing}
        onClick={() => !isProcessing && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (!isProcessing && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void addFiles(e.dataTransfer.files);
        }}
        className={`p-3.5 rounded-2xl border-2 border-dashed cursor-pointer transition text-center space-y-1.5 group shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#438c6f] ${isProcessing ? 'opacity-60 cursor-wait' : ''} ${
          isDragging
            ? 'border-[#438c6f] bg-[#24795e]/15 scale-[1.02]'
            : 'border-[#438c6f]/45 hover:border-[#438c6f] bg-[#202020] hover:bg-[#262626]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={isProcessing}
          onChange={handleFileUpload}
          className="hidden"
        />
        <div className="w-8 h-8 rounded-xl bg-[#24795e]/15 group-hover:bg-[#24795e]/25 text-[#85ccac] flex items-center justify-center mx-auto transition">
          <UploadCloud className="w-4 h-4" />
        </div>
        <div>
          <div className="text-xs font-bold text-white group-hover:text-[#85ccac]">
            {t.imagesUpload}
          </div>
          <div className="text-[10px] text-slate-400">PNG, JPG, WebP, SVG</div>
        </div>
      </div>
      {isProcessing && <p role="status" className="text-[10px] text-[#9be0bb]">{isAr ? 'جارٍ تجهيز الصورة بالحجم المناسب…' : 'Preparing image at an editor-friendly size…'}</p>}
      {uploadError && <p role="alert" className="text-[10px] text-amber-300">{isAr ? 'تعذر تجهيز بعض الصور. جرّب صورة أصغر أو بصيغة PNG/JPEG/WebP.' : 'Some images could not be prepared. Try a smaller PNG, JPEG or WebP image.'}</p>}

      {/* 4. Uploaded Images Section */}
      {uploadedImages.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[#383838]">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <span>{t.imagesUploaded} ({uploadedImages.length})</span>
            <button
              type="button"
              onClick={() => setUploadedImages([])}
              className="text-[10px] text-rose-400 hover:underline flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> {t.imagesClearAll}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {uploadedImages.map((image) => (
              <div
                key={image.id}
                role="button"
                tabIndex={0}
                aria-disabled={isProcessing}
                onClick={() => { if (!isProcessing) void addStoredImage(image.src); }}
                onKeyDown={(e) => {
                  if (!isProcessing && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    void addStoredImage(image.src);
                  }
                }}
                className={`group relative aspect-square rounded-xl overflow-hidden bg-[#171717] border border-[#383838] hover:border-[#438c6f] cursor-pointer transition shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#438c6f] ${isProcessing ? 'pointer-events-none opacity-60' : ''}`}
              >
                <img src={image.src} alt={t.imagesUploaded} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <span className="text-[10px] font-bold text-white bg-[#24795e] px-2 py-1 rounded-md">
                    {t.imagesAddMore}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
