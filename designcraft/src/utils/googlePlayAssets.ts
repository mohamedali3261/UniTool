import type { CanvasPage, GooglePlayAssetType } from '../types';
import { downloadFile } from './download';
import { renderFrameBlob } from './framesRender';

export type GooglePlayRasterFormat = 'png' | 'jpeg';
export type GooglePlayAspectRatio = '1:1' | '4:3' | '3:4' | '16:10' | '10:16' | '16:9' | '9:16';
export type GooglePlayAssetFrame = Pick<CanvasPage, 'id' | 'title' | 'width' | 'height' | 'googlePlayAssetType'>;
export type GooglePlayAssetIssueCode =
  | 'missing'
  | 'too-many'
  | 'dimensions'
  | 'aspect-ratio'
  | 'min-dimension'
  | 'max-dimension'
  | 'missing-required-ratio';

export interface GooglePlayAssetGroupDefinition {
  type: GooglePlayAssetType;
  titleAr: string;
  titleEn: string;
  folder: string;
  minCount: number;
  maxCount: number;
  width?: number;
  height?: number;
  maxBytes?: number;
  minDimension?: number;
  maxDimension?: number;
  screenshot?: boolean;
  aspectRatios?: readonly GooglePlayAspectRatio[];
  requiredAspectRatios?: readonly GooglePlayAspectRatio[];
  /** Required starter sizes to create one time in the editable board. */
  starterAspectRatios?: readonly GooglePlayAspectRatio[];
  specAr: string;
  specEn: string;
}

export interface GooglePlayAssetIssue {
  type: GooglePlayAssetType;
  code: GooglePlayAssetIssueCode;
  frameId?: string;
  aspectRatio?: GooglePlayAspectRatio;
}

export interface GooglePlayAssetGroupInspection extends GooglePlayAssetGroupDefinition {
  frameCount: number;
  validFrameCount: number;
  exportFrames: GooglePlayAssetFrame[];
  issues: GooglePlayAssetIssue[];
}

export interface GooglePlayAssetInspection {
  groups: GooglePlayAssetGroupInspection[];
  issues: GooglePlayAssetIssue[];
  ready: boolean;
}

const SCREENSHOT_BYTES = 8 * 1024 * 1024;

/** Google Play Console's four current listing asset groups. */
export const GOOGLE_PLAY_ASSET_GROUPS: readonly GooglePlayAssetGroupDefinition[] = [
  {
    type: 'app-icon',
    titleAr: 'أيقونة التطبيق',
    titleEn: 'App icon',
    folder: 'app-icon',
    minCount: 1,
    maxCount: 1,
    width: 512,
    height: 512,
    maxBytes: 1 * 1024 * 1024,
    specAr: '512 × 512 بكسل · PNG/JPEG · حتى 1 ميجابايت',
    specEn: '512 × 512 px · PNG/JPEG · up to 1 MB',
  },
  {
    type: 'feature-graphic',
    titleAr: 'الصورة الترويجية',
    titleEn: 'Feature graphic',
    folder: 'feature-graphic',
    minCount: 1,
    maxCount: 1,
    width: 1024,
    height: 500,
    maxBytes: 15 * 1024 * 1024,
    specAr: '1024 × 500 بكسل · PNG/JPEG · حتى 15 ميجابايت',
    specEn: '1024 × 500 px · PNG/JPEG · up to 15 MB',
  },
  {
    type: 'phone-screenshot',
    titleAr: 'لقطات الهاتف',
    titleEn: 'Phone screenshots',
    folder: 'phone-screenshots',
    minCount: 2,
    maxCount: 8,
    maxBytes: SCREENSHOT_BYTES,
    minDimension: 320,
    maxDimension: 3840,
    screenshot: true,
    aspectRatios: ['9:16', '16:9'],
    starterAspectRatios: ['9:16', '16:9'],
    specAr: '2–8 صور · 9:16 أو 16:9 · كل ضلع 320–3840 بكسل · حتى 8 ميجابايت للصورة',
    specEn: '2–8 images · 9:16 or 16:9 · sides 320–3840 px · up to 8 MB each',
  },
  {
    type: 'foldable-screenshot',
    titleAr: 'لقطات الأجهزة القابلة للطي',
    titleEn: 'Foldable screenshots',
    folder: 'foldable-screenshots',
    minCount: 3,
    maxCount: 8,
    maxBytes: SCREENSHOT_BYTES,
    minDimension: 960,
    maxDimension: 3840,
    screenshot: true,
    aspectRatios: ['4:3', '3:4', '16:10', '10:16', '1:1', '16:9', '9:16'],
    requiredAspectRatios: ['1:1', '4:3', '10:16'],
    starterAspectRatios: ['1:1', '4:3', '10:16'],
    specAr: '3–8 صور · مطلوب 1:1 و4:3 و10:16 · أضلاع 960–3840 بكسل · حتى 8 ميجابايت للصورة',
    specEn: '3–8 images · required 1:1, 4:3 and 10:16 · sides 960–3840 px · up to 8 MB each',
  },
] as const;

const VALID_ASSET_TYPES = new Set<GooglePlayAssetType>(GOOGLE_PLAY_ASSET_GROUPS.map((group) => group.type));
const TEMPLATE_CATEGORY_TO_ASSET_TYPE: Record<string, GooglePlayAssetType> = {
  'gp-icon': 'app-icon',
  'gp-feature': 'feature-graphic',
  'gp-phone': 'phone-screenshot',
  'gp-foldable': 'foldable-screenshot',
  // Fold older tablet templates into the current foldable-screenshot slot.
  'gp-tablet7': 'foldable-screenshot',
  'gp-tablet10': 'foldable-screenshot',
};

export function googlePlayAssetTypeFromTemplateCategory(category: string): GooglePlayAssetType | undefined {
  return TEMPLATE_CATEGORY_TO_ASSET_TYPE[category];
}

export function matchesGooglePlayAspectRatio(
  frame: Pick<GooglePlayAssetFrame, 'width' | 'height'>,
  ratio: GooglePlayAspectRatio,
): boolean {
  const [widthRatio, heightRatio] = ratio.split(':').map(Number);
  return widthRatio > 0 && heightRatio > 0 && frame.width * heightRatio === frame.height * widthRatio;
}

/** Arrange each asset group as a neighboring column with its editable frames stacked inside. */
export function layoutGooglePlayAssetBoard<T extends GooglePlayAssetFrame>(
  frames: readonly T[],
  gap = 140,
): Array<T & { x: number; y: number }> {
  const laidOut: Array<T & { x: number; y: number }> = [];
  const placedIds = new Set<string>();
  let columnX = 0;

  for (const group of GOOGLE_PLAY_ASSET_GROUPS) {
    const groupFrames = frames.filter((frame) => inferGooglePlayAssetType(frame) === group.type);
    if (groupFrames.length === 0) continue;

    const columnWidth = Math.max(...groupFrames.map((frame) => frame.width));
    let rowY = 0;
    for (const frame of groupFrames) {
      laidOut.push({
        ...frame,
        x: Math.round(columnX + (columnWidth - frame.width) / 2),
        y: Math.round(rowY),
      } as T & { x: number; y: number });
      placedIds.add(frame.id);
      rowY += frame.height + gap;
    }
    columnX += columnWidth + gap;
  }

  // Keep unexpected/legacy frames instead of silently dropping them from the board.
  const ungrouped = frames.filter((frame) => !placedIds.has(frame.id));
  for (const frame of ungrouped) {
    laidOut.push({ ...frame, x: Math.round(columnX), y: 0 } as T & { x: number; y: number });
    columnX += frame.width + gap;
  }
  return laidOut;
}

function tokensFromTitle(title: string): string[] {
  return (title || '').normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

/** Resolve legacy projects by explicit type, title, or exact asset dimensions. */
export function inferGooglePlayAssetType(frame: GooglePlayAssetFrame): GooglePlayAssetType | undefined {
  if (frame.googlePlayAssetType === 'tablet-7-screenshot' || frame.googlePlayAssetType === 'tablet-10-screenshot') {
    return 'foldable-screenshot';
  }
  if (frame.googlePlayAssetType && VALID_ASSET_TYPES.has(frame.googlePlayAssetType)) {
    return frame.googlePlayAssetType;
  }

  const tokens = tokensFromTitle(frame.title);
  const has = (...words: string[]) => words.some((word) => tokens.includes(word));
  const hasFoldable = has('foldable', 'folded', 'unfolded', 'fold', 'مطوي', 'مطوية', 'مفتوح', 'للطي', 'قابل');
  const hasTablet = has('tablet', 'tab', 'تابلت', 'لوحي');
  if (hasFoldable || hasTablet) return 'foldable-screenshot';
  if (has('icon', 'أيقونة', 'ايقونة')) return 'app-icon';
  if (has('feature', 'banner', 'بنر', 'بانر')) return 'feature-graphic';
  if (frame.width === 512 && frame.height === 512) return 'app-icon';
  if (frame.width === 1024 && frame.height === 500) return 'feature-graphic';
  if (has('phone', 'mobile', 'screenshot', 'shot', 'لقطة', 'هاتف', 'موبايل', 'جوال')) {
    return 'phone-screenshot';
  }
  return undefined;
}

function issueForFrame(type: GooglePlayAssetType, frame: GooglePlayAssetFrame): GooglePlayAssetIssueCode | undefined {
  const group = GOOGLE_PLAY_ASSET_GROUPS.find((item) => item.type === type);
  if (!group) return undefined;
  if (group.width !== undefined && group.height !== undefined) {
    return frame.width === group.width && frame.height === group.height ? undefined : 'dimensions';
  }
  if (group.minDimension !== undefined && Math.min(frame.width, frame.height) < group.minDimension) return 'min-dimension';
  if (group.maxDimension !== undefined && Math.max(frame.width, frame.height) > group.maxDimension) return 'max-dimension';
  if (group.aspectRatios && !group.aspectRatios.some((ratio) => matchesGooglePlayAspectRatio(frame, ratio))) {
    return 'aspect-ratio';
  }
  return undefined;
}

export function inspectGooglePlayAssets(frames: readonly GooglePlayAssetFrame[]): GooglePlayAssetInspection {
  const typedFrames = new Map<GooglePlayAssetType, GooglePlayAssetFrame[]>();
  for (const frame of frames) {
    const type = inferGooglePlayAssetType(frame);
    if (!type) continue;
    const list = typedFrames.get(type) || [];
    list.push(frame);
    typedFrames.set(type, list);
  }

  const validFrames = new Map<GooglePlayAssetType, GooglePlayAssetFrame[]>();
  const invalidIssues: GooglePlayAssetIssue[] = [];
  for (const group of GOOGLE_PLAY_ASSET_GROUPS) {
    const groupFrames = typedFrames.get(group.type) || [];
    const valid: GooglePlayAssetFrame[] = [];
    for (const frame of groupFrames) {
      const code = issueForFrame(group.type, frame);
      if (code) invalidIssues.push({ type: group.type, code, frameId: frame.id });
      else valid.push(frame);
    }
    validFrames.set(group.type, valid);
  }

  const groups = GOOGLE_PLAY_ASSET_GROUPS.map((definition): GooglePlayAssetGroupInspection => {
    const directFrames = typedFrames.get(definition.type) || [];
    const validDirectFrames = validFrames.get(definition.type) || [];
    const groupIssues = invalidIssues.filter((issue) => issue.type === definition.type);

    if (directFrames.length > definition.maxCount) groupIssues.push({ type: definition.type, code: 'too-many' });
    if (validDirectFrames.length < definition.minCount) groupIssues.push({ type: definition.type, code: 'missing' });
    for (const aspectRatio of definition.requiredAspectRatios || []) {
      if (!validDirectFrames.some((frame) => matchesGooglePlayAspectRatio(frame, aspectRatio))) {
        groupIssues.push({ type: definition.type, code: 'missing-required-ratio', aspectRatio });
      }
    }

    return {
      ...definition,
      frameCount: directFrames.length,
      validFrameCount: validDirectFrames.length,
      exportFrames: [...validDirectFrames],
      issues: groupIssues,
    };
  });

  const issues = groups.flatMap((group) => group.issues);
  return { groups, issues, ready: issues.length === 0 };
}

export function googlePlayAssetIssueMessage(
  code: GooglePlayAssetIssueCode,
  isAr: boolean,
  aspectRatio?: GooglePlayAspectRatio,
): string {
  if (code === 'too-many') return isAr ? 'تجاوز العدد الحد الأقصى لهذه الفئة.' : 'The maximum for this asset category was exceeded.';
  if (code === 'missing') return isAr ? 'أضف الصور المطلوبة لإكمال هذه الفئة.' : 'Add the required images for this category.';
  if (code === 'dimensions') return isAr ? 'المقاس المطلوب غير مطابق.' : 'The required pixel dimensions do not match.';
  if (code === 'min-dimension') return isAr ? 'أحد الأضلاع أصغر من الحد الأدنى المطلوب.' : 'A side is below the minimum required dimension.';
  if (code === 'max-dimension') return isAr ? 'أحد الأضلاع يتجاوز الحد الأقصى 3840 بكسل.' : 'A side exceeds the 3840 px maximum.';
  if (code === 'missing-required-ratio') {
    return isAr ? `أضف لقطة بنسبة ${aspectRatio || 'مطلوبة'}.` : `Add a screenshot with the required ${aspectRatio || 'aspect'} ratio.`;
  }
  return isAr ? 'نسبة الأبعاد غير مقبولة لهذه الفئة.' : 'The aspect ratio is not accepted for this category.';
}

function safeFilePart(value: string, fallback: string): string {
  return (value || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}._-]+/gu, '')
    .slice(0, 60) || fallback;
}

function groupFileName(type: GooglePlayAssetType, frame: GooglePlayAssetFrame, index: number, extension: string): string {
  if (type === 'app-icon') return `app-icon/icon.${extension}`;
  if (type === 'feature-graphic') return `feature-graphic/feature-graphic.${extension}`;
  const group = GOOGLE_PLAY_ASSET_GROUPS.find((item) => item.type === type)!;
  const label = type === 'phone-screenshot' ? 'phone' : 'foldable';
  return `${group.folder}/${String(index + 1).padStart(2, '0')}-${label}-${safeFilePart(frame.title, `screenshot-${index + 1}`)}.${extension}`;
}

export async function exportGooglePlayAssetsZip(
  frames: CanvasPage[],
  format: GooglePlayRasterFormat,
  archiveTitle: string,
): Promise<void> {
  const inspection = inspectGooglePlayAssets(frames);
  if (!inspection.ready) throw Error('GOOGLE_PLAY_ASSET_VALIDATION');

  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const extension = format === 'jpeg' ? 'jpg' : 'png';
  const renderedByFrameId = new Map<string, Blob>();
  const manifestAssets: Array<{ file: string; type: GooglePlayAssetType; width: number; height: number; bytes: number }> = [];

  for (const group of inspection.groups) {
    for (let index = 0; index < group.exportFrames.length; index += 1) {
      const frame = group.exportFrames[index];
      let blob = renderedByFrameId.get(frame.id);
      if (!blob) {
        blob = await renderFrameBlob(frame as CanvasPage, format, 0.94, 1);
        if (group.maxBytes !== undefined && blob.size > group.maxBytes) {
          throw Error(`GOOGLE_PLAY_FILE_TOO_LARGE:${group.type}`);
        }
        renderedByFrameId.set(frame.id, blob);
      }
      const file = groupFileName(group.type, frame, index, extension);
      zip.file(file, blob, { compression: 'STORE' });
      manifestAssets.push({ file, type: group.type, width: frame.width, height: frame.height, bytes: blob.size });
    }
  }

  const readme = [
    'Google Play listing assets / أصول صفحة Google Play',
    '',
    'App icon: 512 × 512 px, PNG or JPEG, maximum 1 MB.',
    'Feature graphic: 1024 × 500 px, PNG or JPEG, maximum 15 MB.',
    'Phone screenshots: 2–8, PNG or JPEG, 9:16 or 16:9, each side 320–3840 px, maximum 8 MB each.',
    'Foldable screenshots: 3–8, PNG or JPEG, each side 960–3840 px, maximum 8 MB each. Include one 1:1 unfolded, one 4:3 unfolded, and one 10:16 folded portrait screenshot. Additional accepted ratios: 3:4, 16:10, 16:9 and 9:16.',
    '',
    'أيقونة التطبيق: 512 × 512 بكسل، PNG أو JPEG، بحد أقصى 1 ميجابايت.',
    'الصورة الترويجية: 1024 × 500 بكسل، PNG أو JPEG، بحد أقصى 15 ميجابايت.',
    'لقطات الهاتف: من صورتين إلى 8، PNG أو JPEG، بنسبة 9:16 أو 16:9، والأضلاع 320–3840 بكسل، وبحد أقصى 8 ميجابايت للصورة.',
    'لقطات الأجهزة القابلة للطي: من 3 إلى 8، PNG أو JPEG، والأضلاع 960–3840 بكسل، وبحد أقصى 8 ميجابايت للصورة. أضف لقطة مفتوحة 1:1 وأخرى مفتوحة 4:3 ولقطة خارجية مطوية رأسية 10:16. النسب الإضافية المقبولة: 3:4 و16:10 و16:9 و9:16.',
  ].join('\n');
  zip.file('README.txt', readme);
  zip.file('manifest.json', JSON.stringify({ format, assets: manifestAssets }, null, 2));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = safeFilePart(archiveTitle, 'google-play-assets');
  downloadFile(zipBlob, `${filename}-google-play-assets.zip`);
}
