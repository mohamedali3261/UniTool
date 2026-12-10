import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Sparkles,
  Download,
  ExternalLink,
  Loader2,
  Image as ImageIcon,
  Languages,
  CheckCircle2
} from 'lucide-react';
import { useDcLang } from '../../../hooks/useDcLang';
import {
  searchPexelsPhotos,
  fetchCuratedPexelsPhotos,
  PexelsPhoto
} from '../../../services/pexelsService';

interface PexelsSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectImage: (imageUrl: string, photoTitle?: string) => void | Promise<void>;
}

const getPopularSearchSuggestions = (t: ReturnType<typeof useDcLang>['t']) => [
  { ar: t.pxNature, en: 'nature landscape' },
  { ar: t.pxTech, en: 'artificial intelligence tech' },
  { ar: t.pxDarkBg, en: 'dark luxury minimal background' },
  { ar: t.pxBusiness, en: 'modern office business' },
  { ar: t.pxAbstract, en: 'abstract neon 3d geometric' },
  { ar: t.pxFood, en: 'delicious gourmet food' },
  { ar: t.pxCoffee, en: 'specialty coffee cafe' },
  { ar: t.pxCars, en: 'luxury sports cars' },
  { ar: t.pxPeople, en: 'people teamwork lifestyle' },
  { ar: t.pxFashion, en: 'fashion style aesthetic' },
  { ar: t.pxCities, en: 'city skyline night architecture' },
  { ar: t.pxGaming, en: 'gaming setup esports' },
  { ar: t.pxTravel, en: 'travel tropical beach vacation' },
  { ar: t.pxSales, en: 'shopping store discount' }
];

export const PexelsSearchModal: React.FC<PexelsSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectImage
}) => {
  const { t, lang } = useDcLang();
  const isAr = lang === 'ar';
  const POPULAR_SEARCH_SUGGESTIONS = getPopularSearchSuggestions(t);
  const [query, setQuery] = useState('');
  const [translatedQuery, setTranslatedQuery] = useState('');
  const [photos, setPhotos] = useState<PexelsPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [selectedPhotoId, setSelectedPhotoId] = useState<number | null>(null);
  const [isAddingImage, setIsAddingImage] = useState(false);
  const addingImageRef = useRef(false);
  // Fallback: when dropping the direct image URL fails (network/proxy), refetch via fetch → blob → objectURL
  const [fallbackSrcs, setFallbackSrcs] = useState<Record<number, string>>({});

  const handleImgError = async (photo: PexelsPhoto) => {
    if (fallbackSrcs[photo.id]) return;
    const url = photo.src.medium || photo.src.large || photo.src.original;
    try {
      const blob = await fetch(url).then((r) => {
        if (!r.ok) throw new Error('bad status');
        return r.blob();
      });
      setFallbackSrcs((prev) => ({
        ...prev,
        [photo.id]: URL.createObjectURL(blob)
      }));
    } catch {
      // still unreachable — keep the alt-text placeholder card
    }
  };

  // Load curated photos initially
  useEffect(() => {
    if (isOpen) {
      loadInitialPhotos();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const loadInitialPhotos = async () => {
    setIsLoading(true);
    try {
      const res = await fetchCuratedPexelsPhotos(1, 30);
      setPhotos(res.photos);
      setTotalResults(res.totalResults);
      setTranslatedQuery(t.pxCurated);
      setPage(1);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      loadInitialPhotos();
      return;
    }

    setIsLoading(true);
    try {
      const res = await searchPexelsPhotos(searchTerm, 1, 30);
      setPhotos(res.photos);
      setTranslatedQuery(res.englishQuery);
      setTotalResults(res.totalResults);
      setPage(1);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoading) return;
    const nextPage = page + 1;
    setIsLoading(true);
    try {
      let res;
      if (query.trim()) {
        res = await searchPexelsPhotos(query, nextPage, 30);
      } else {
        res = await fetchCuratedPexelsPhotos(nextPage, 30);
      }
      setPhotos((prev) => [...prev, ...res.photos]);
      setPage(nextPage);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectPhoto = async (photo: PexelsPhoto) => {
    if (addingImageRef.current) return;
    addingImageRef.current = true;
    setIsAddingImage(true);
    setSelectedPhotoId(photo.id);
    const bestUrl = photo.src.large2x || photo.src.large || photo.src.original;
    try {
      await onSelectImage(bestUrl, photo.alt || 'Pexels Photo');
    } catch (error) {
      console.error('Error adding selected stock image:', error);
    } finally {
      addingImageRef.current = false;
      setIsAddingImage(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#171717] border border-[#383838] rounded-2xl w-full max-w-5xl h-[92vh] max-h-[850px] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-3 sm:p-4 border-b border-[#2e2e2e] flex items-center justify-between bg-[#202020]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#24795e]/20 text-[#85ccac] flex items-center justify-center border border-[#438c6f]/40">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>{t.pxLibrary}</span>
                <span className="text-[10px] bg-[#24795e]/20 text-[#85ccac] px-2 py-0.5 rounded-full font-normal border border-[#438c6f]/40">
                  4K
                </span>
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            title={t.close}
            className="w-7 h-7 rounded-lg bg-[#2c2c2c] hover:bg-[#383838] text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar & Auto-translate Bar */}
        <div className="p-4 sm:p-5 border-b border-[#2e2e2e] bg-[#1c1c1c] space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch(query);
            }}
            className="relative flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={t.pxSearchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-[#202020] border border-[#383838] rounded-xl pr-10 pl-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#438c6f] shadow-inner"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    loadInitialPhotos();
                  }}
                  aria-label={t.clearSearch}
                  title={t.clearSearch}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-[#24795e] hover:bg-[#1d634b] active:bg-[#174e3a] text-white font-bold text-sm rounded-xl transition flex items-center gap-1.5 shadow-md shadow-black/20 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{t.pxSearch}</span>
            </button>
          </form>

          {/* Translation Status & Suggestion Pills */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {translatedQuery && (
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <span className="text-[#85ccac] font-semibold flex items-center gap-1">
                  <Languages className="w-3 h-3" /> {t.pxTranslatedTo}
                </span>
                <span className="bg-[#202020] px-2 py-0.5 rounded border border-[#383838] text-[#85ccac] font-mono text-[10px]">
                  {translatedQuery}
                </span>
                {totalResults > 0 && (
                  <span className="text-slate-500">({totalResults} {t.pxResults})</span>
                )}
              </div>
            )}
          </div>

          {/* Quick Suggestions Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            {POPULAR_SEARCH_SUGGESTIONS.map((item, idx) => {
              const term = isAr ? item.ar : item.en;
              return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQuery(term);
                  handleSearch(term);
                }}
                className="px-3 py-1 rounded-xl bg-[#202020] hover:bg-[#2c2c2c] border border-[#383838] text-slate-300 hover:text-white text-[11px] font-medium whitespace-nowrap transition"
              >
                {term}
              </button>
              );
            })}
          </div>
        </div>

        {/* Photos Grid Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {isLoading && photos.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center space-y-3 text-slate-400 py-16">
              <Loader2 className="w-8 h-8 text-[#85ccac] animate-spin" />
              <p className="text-sm">{t.pxLoading}</p>
            </div>
          ) : photos.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center space-y-3 text-slate-400 py-16">
              <ImageIcon className="w-12 h-12 text-slate-600" />
              <p className="text-sm font-bold text-slate-300">{t.pxNoResults}</p>
              <p className="text-xs text-slate-500">{t.pxTryAgain}</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {photos.map((photo) => {
                  const isSelected = selectedPhotoId === photo.id;
                  return (
                    <div
                      key={photo.id}
                      onClick={() => { void handleSelectPhoto(photo); }}
                      aria-disabled={isAddingImage}
                      className={`group relative rounded-xl overflow-hidden bg-[#202020] border cursor-pointer transition shadow-md ${isAddingImage ? 'pointer-events-none opacity-60' : ''} ${
                        isSelected
                          ? 'border-[#438c6f] ring-2 ring-[#438c6f]/50'
                          : 'border-[#2e2e2e] hover:border-[#438c6f] hover:scale-[1.02]'
                      }`}
                      style={{ aspectRatio: photo.width / photo.height || '4/3' }}
                    >
                      <img
                        src={fallbackSrcs[photo.id] || photo.src.medium || photo.src.large}
                        alt={photo.alt || 'Stock Photo'}
                        loading="lazy"
                        onError={() => handleImgError(photo)}
                        className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                      />

                      {/* Overlay on hover */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition flex flex-col justify-between p-2.5">
                        <div className="flex justify-end">
                          <span className="bg-[#24795e] text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow flex items-center gap-1">
                            {isSelected ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> {t.pxInserted}
                              </>
                            ) : (
                              <>
                                <Download className="w-3 h-3" /> {t.pxInsert}
                              </>
                            )}
                          </span>
                        </div>

                        <div>
                          <p className="text-[11px] text-white font-medium line-clamp-1">
                            {photo.alt || 'Pexels Photo'}
                          </p>
                          <p className="text-[9px] text-slate-300 truncate">
                            {t.pxPhotographer} {photo.photographer}
                          </p>
                        </div>
                      </div>

                      {isAddingImage && isSelected && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45" role="status">
                          <Loader2 className="w-6 h-6 animate-spin text-white" />
                        </div>
                      )}
                      {isSelected && !isAddingImage && (
                        <div className="absolute top-2 left-2 bg-emerald-500 text-white p-1 rounded-full shadow-lg">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Load More Button */}
              <div className="text-center pt-2 pb-4">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoading}
                  className="px-6 py-2.5 bg-[#202020] hover:bg-[#2c2c2c] border border-[#383838] rounded-xl text-xs font-bold text-slate-200 hover:text-white transition inline-flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#85ccac]" />}
                  <span>{t.pxLoadMore}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
