const DISMISSED_DATASET_KEY = 'hpDismissing';

/**
 * Dismisses the shared `#home-preloader` overlay once the current page has mounted.
 * Safe to invoke multiple times across page roots and `SiteNavbar`.
 */
export function dismissHomePreloader(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const preloader = document.getElementById('home-preloader');
  if (!preloader) return;
  if (preloader.dataset[DISMISSED_DATASET_KEY] === '1') return;
  preloader.dataset[DISMISSED_DATASET_KEY] = '1';

  const reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const elapsed =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : 0;
  const waitMs = reduced ? 0 : Math.max(0, Math.round(750 - elapsed));

  const hide = () => {
    const current = document.getElementById('home-preloader');
    if (!current) {
      document.getElementById('home-preloader-style')?.remove();
      return;
    }
    current.classList.add('is-done');
    window.setTimeout(() => {
      current.remove();
      document.getElementById('home-preloader-style')?.remove();
    }, reduced ? 0 : 320);
  };

  window.setTimeout(hide, waitMs);
}
