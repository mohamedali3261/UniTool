type TextBoxWidthOptions = {
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string | number;
  fontStyle?: string;
  maxWidth: number;
};

type MeasureLine = (line: string, font: string) => number;

let measureContext: CanvasRenderingContext2D | null | undefined;

function getMeasureContext() {
  if (measureContext !== undefined) return measureContext;
  measureContext =
    typeof document === 'undefined'
      ? null
      : document.createElement('canvas').getContext('2d');
  return measureContext;
}

/**
 * Keep a new text object's selection bounds close to its rendered text instead
 * of retaining the much wider temporary wrapping column used to create it.
 * The original width remains the maximum wrapping width: if any source line
 * needs wrapping, it is preserved unchanged.
 */
export function fitTextBoxWidthToContent(
  { text, fontFamily, fontSize, fontWeight, fontStyle = 'normal', maxWidth }: TextBoxWidthOptions,
  measureLine?: MeasureLine,
): number {
  if (
    !text.trim() ||
    !Number.isFinite(maxWidth) ||
    maxWidth <= 0 ||
    !Number.isFinite(fontSize) ||
    fontSize <= 0
  ) {
    return maxWidth;
  }

  const context = measureLine ? null : getMeasureContext();
  if (!measureLine && !context) return maxWidth;

  const quotedFamily = `"${fontFamily.replace(/"/g, '\\"')}"`;
  const font = `${fontStyle && fontStyle !== 'normal' ? `${fontStyle} ` : ''}${fontWeight || 400} ${fontSize}px ${quotedFamily}`;
  if (context) {
    context.font = font;
    context.direction = /[\u0590-\u08ff]/.test(text) ? 'rtl' : 'ltr';
  }

  const widths = text.split(/\r\n|\r|\n/).map((line) => {
    try {
      return measureLine
        ? measureLine(line, font)
        : context!.measureText(line).width;
    } catch {
      return NaN;
    }
  });
  if (widths.some((width) => !Number.isFinite(width) || width > maxWidth)) {
    return maxWidth;
  }

  const naturalWidth = Math.max(0, ...widths);
  const breathingRoom = Math.max(8, fontSize * 0.16);
  const fittedWidth = Math.max(20, Math.ceil(naturalWidth + breathingRoom));
  return Math.min(maxWidth, fittedWidth);
}

/**
 * Refit a centered Fabric Textbox after its typography changes or a corner
 * scale. Multi-line side resizing remains an explicit wrap-width edit, while
 * a single unwrapped line no longer keeps an oversized selection box.
 */
export function fitTextboxObjectToContent(
  object: any,
  measureLine?: MeasureLine,
): boolean {
  if (
    !object ||
    object.type !== 'textbox' ||
    object.originX !== 'center' ||
    object.textAlign !== 'center' ||
    object.isEditing ||
    object.charSpacing ||
    object.path ||
    object.backgroundColor ||
    Object.values(object.styles || {}).some((line: any) => line && Object.keys(line).length > 0)
  ) {
    return false;
  }

  const currentWidth = Number(object.width);
  if (!Number.isFinite(currentWidth) || currentWidth <= 0) return false;

  const nextWidth = fitTextBoxWidthToContent(
    {
      text: String(object.text ?? ''),
      fontFamily: String(object.fontFamily || 'Cairo'),
      fontSize: Number(object.fontSize),
      fontWeight: object.fontWeight ?? 400,
      fontStyle: String(object.fontStyle || 'normal'),
      maxWidth: currentWidth,
    },
    measureLine,
  );
  if (nextWidth >= currentWidth - 1) return false;

  object.set('width', nextWidth);
  object.initDimensions?.();
  object.setCoords?.();
  object.dirty = true;
  return true;
}
