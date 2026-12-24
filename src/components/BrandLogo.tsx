/**
 * The transparent UniTool lockup: the teal gear-and-wrench emblem on the left
 * and the UniTool wordmark on the right in one horizontal image.
 *
 * Both theme assets keep their own alpha, so the brand is drawn straight on
 * the page. The dark theme swaps in `UniTool_logo_dark.png` with lighter
 * lettering; no plate or box is painted behind either version.
 */
export function BrandLogo({
  width = 128,
  height = 40,
  className,
}: {
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <img
      src="/UniTool_logo.png?v=2"
      data-dark-src="/UniTool_logo_dark.png?v=2"
      alt="UniTool"
      width={width}
      height={height}
      className={className ?? "unitool-brand-logo"}
      draggable={false}
      decoding="async"
    />
  );
}
