import type { CanvasPage, GooglePlayAssetType } from '../types';
import { downloadFile } from './download';
import { renderFrameBlob } from './framesRender';

export type GooglePlayRasterFormat = 'png' | 'jpeg';
export type GooglePlayAssetFrame = Pick<CanvasPage, 'id' | 'title' | 'width' | 'height' | 'googlePlayAssetType'>;
export type GooglePlayAssetIssueCode = 'missing' | 'too-many' | 'dimensions' | 'aspect-ratio' | 'min-dimension';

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
  screenshot?: boolean;
}

export interface GooglePlayAssetIssue {
  type: GooglePlayAssetType;
  code: GooglePlayAssetIssueCode;
  frameId?: string;
}

export interface GooglePlayAssetGroupInspection extends GooglePlayAssetGroupDefinition {
  frameCount: number;
  validFrameCount: number;
  reusedCount: number;
  reusedFrameIds: string[];
  exportFrames: GooglePlayAssetFrame[];
  issues: GooglePlayAssetIssue[];
}

export interface GooglePlayAssetInspection {
  groups: GooglePlayAssetGroupInspection[];
  issues: GooglePlayAssetIssue[];
  ready: boolean;
}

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
  },
  {
    type: 'phone-screenshot',
    titleAr: 'لقطات الهاتف',
    titleEn: 'Phone screenshots',
    folder: 'phone-screenshots',
    minCount: 2,
    maxCount: 8,
    screenshot: true,
  },
  {
    type: 'tablet-7-screenshot',
    titleAr: 'لقطات تابلت 7 بوصة',
    titleEn: '7-inch tablet screenshots',
    folder: 'tablet-7-screenshots',
    minCount: 2,
    maxCount: 8,
    screenshot: true,
  },
  {
    type: 'tablet-10-screenshot',
    titleAr: 'لقطات تابلت 10 بوصة',
    titleEn: '10-inch tablet screenshots',
    folder: 'tablet-10-screenshots',
    minCount: 2,
    maxCount: 8,
    screenshot: true,
  },
] as const;

const VALID_ASSET_TYPES = new Set<GooglePlayAssetType>(GOOGLE_PLAY_ASSET_GROUPS.map((group) => group.type));
const TEMPLATE_CATEGORY_TO_ASSET_TYPE: Record<string, GooglePlayAssetType> = {
  'gp-icon': 'app-icon',
  'gp-feature': 'feature-graphic',
  'gp-phone': 'phone-screenshot',
  'gp-tablet7': 'tablet-7-screenshot',
  'gp-tablet10': 'tablet-10-screenshot',
};

export function googlePlayAssetTypeFromTemplateCategory(category: string): GooglePlayAssetType | undefined {
  return TEMPLATE_CATEGORY_TO_ASSET_TYPE[category];
}

function tokensFromTitle(title: string): string[] {
  return (title || '').normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

/** Resolve old projects by title/dimensions; new Play template frames carry an explicit type. */
export function inferGooglePlayAssetType(frame: GooglePlayAssetFrame): GooglePlayAssetType | undefined {
  if (frame.googlePlayAssetType && VALID_ASSET_TYPES.has(frame.googlePlayAssetType)) {
    return frame.googlePlayAssetType;
  }

  const tokens = tokensFromTitle(frame.title);
  const has = (...words: string[]) => words.some((word) => tokens.includes(word));
  const hasTablet = has('tablet', 'tab', 'تابلت', 'لوحي');
  if (hasTablet && has('7', '٧')) return 'tablet-7-screenshot';
  if (hasTablet && has('10', '١٠')) return 'tablet-10-screenshot';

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
  const group = GOOGLE_PLAY_ASSET_GROUPS.find((item) => item.type === type)!;
  if (group.width !== undefined && group.height !== undefined) {
    return frame.width === group.width && frame.height === group.height ? undefined : 'dimensions';
  }
  if (Math.min(frame.width, frame.height) < 320) return 'min-dimension';
  const isPortrait = frame.width * 16 === frame.height * 9;
  const isLandscape = frame.width * 9 === frame.height * 16;
  if (!isPortrait && !isLandscape) return 'aspect-ratio';
  return undefined;
}

export function inspectGooglePlayAssets(
  frames: readonly GooglePlayAssetFrame[],
  reusePhoneForTablets = true,
): GooglePlayAssetInspection {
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

  const phoneFrames = validFrames.get('phone-screenshot') || [];
  const groups = GOOGLE_PLAY_ASSET_GROUPS.map((definition): GooglePlayAssetGroupInspection => {
    const directFrames = typedFrames.get(definition.type) || [];
    const validDirectFrames = validFrames.get(definition.type) || [];
    const groupIssues = invalidIssues.filter((issue) => issue.type === definition.type);
    let exportFrames = [...validDirectFrames];
    let reusedCount = 0;
    const reusedFrameIds: string[] = [];

    if (
      reusePhoneForTablets &&
      definition.screenshot &&
      (definition.type === 'tablet-7-screenshot' || definition.type === 'tablet-10-screenshot') &&
      exportFrames.length < definition.minCount
    ) {
      const existingIds = new Set(exportFrames.map((frame) => frame.id));
      for (const phoneFrame of phoneFrames) {
        if (exportFrames.length >= definition.minCount) break;
        if (existingIds.has(phoneFrame.id)) continue;
        exportFrames.push(phoneFrame);
        existingIds.add(phoneFrame.id);
        reusedFrameIds.push(phoneFrame.id);
        reusedCount += 1;
      }
    }

    if (directFrames.length > definition.maxCount || exportFrames.length > definition.maxCount) {
      groupIssues.push({ type: definition.type, code: 'too-many' });
    }
    if (exportFrames.length < definition.minCount) {
      groupIssues.push({ type: definition.type, code: 'missing' });
    }

    return {
      ...definition,
      frameCount: directFrames.length,
      validFrameCount: validDirectFrames.length,
      reusedCount,
      reusedFrameIds,
      exportFrames,
      issues: groupIssues,
    };
  });

  const issues = groups.flatMap((group) => group.issues);
  return { groups, issues, ready: issues.length === 0 };
}

export function googlePlayAssetIssueMessage(
  code: GooglePlayAssetIssueCode,
  isAr: boolean,
): string {
  if (code === 'too-many') return isAr ? 'تجاوز العدد الحد الأقصى لهذه الفئة.' : 'The maximum for this asset category was exceeded.';
  if (code === 'missing') return isAr ? 'أضف الصور المطلوبة لإكمال هذه الفئة.' : 'Add the required images for this category.';
  if (code === 'dimensions') return isAr ? 'المقاس المطلوب غير مطابق.' : 'The required pixel dimensions do not match.';
  if (code === 'min-dimension') return isAr ? 'يجب ألا يقل كل بُعد عن 320 بكسل.' : 'Both dimensions must be at least 320 px.';
  return isAr ? 'استخدم نسبة 9:16 أو 16:9.' : 'Use a 9:16 or 16:9 aspect ratio.';
}

function safeFilePart(value: string, fallback: string): string {
  return (value || fallback)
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
  const label = type === 'phone-screenshot' ? 'phone' : type === 'tablet-7-screenshot' ? 'tablet-7' : 'tablet-10';
  return `${group.folder}/${String(index + 1).padStart(2, '0')}-${label}-${safeFilePart(frame.title, `screenshot-${index + 1}`)}.${extension}`;
}

export async function exportGooglePlayAssetsZip(
  frames: CanvasPage[],
  format: GooglePlayRasterFormat,
  archiveTitle: string,
  reusePhoneForTablets = true,
): Promise<void> {
  const inspection = inspectGooglePlayAssets(frames, reusePhoneForTablets);
  if (!inspection.ready) throw Error('GOOGLE_PLAY_ASSET_VALIDATION');

  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const extension = format === 'jpeg' ? 'jpg' : 'png';
  const renderedByFrameId = new Map<string, Blob>();
  const manifestAssets: Array<{ file: string; type: GooglePlayAssetType; width: number; height: number; bytes: number; reusedFromPhone: boolean }> = [];

  for (const group of inspection.groups) {
    for (let index = 0; index < group.exportFrames.length; index += 1) {
      const frame = group.exportFrames[index];
      let blob = renderedByFrameId.get(frame.id);
      if (!blob) {
        blob = await renderFrameBlob(frame as CanvasPage, format, 0.94, 1);
        const maxBytes = group.maxBytes;
        if (maxBytes !== undefined && blob.size > maxBytes) {
          throw Error(`GOOGLE_PLAY_FILE_TOO_LARGE:${group.type}`);
        }
        renderedByFrameId.set(frame.id, blob);
      }
      const file = groupFileName(group.type, frame, index, extension);
      zip.file(file, blob, { compression: 'STORE' });
      manifestAssets.push({
        file,
        type: group.type,
        width: frame.width,
        height: frame.height,
        bytes: blob.size,
        reusedFromPhone: group.reusedFrameIds.includes(frame.id),
      });
    }
  }

  const readme = [
    'Google Play listing assets / أصول صفحة Google Play',
    '',
    'App icon: 512 × 512 px, PNG or JPEG, maximum 1 MB.',
    'Feature graphic: 1024 × 500 px, PNG or JPEG, maximum 15 MB.',
    'Phone and tablet screenshots: 2–8 per folder, 9:16 or 16:9, both dimensions at least 320 px.',
    'Tablet folders may reuse valid phone screenshots when fewer than two dedicated tablet frames are supplied.',
    '',
    'أيقونة التطبيق: 512 × 512 بكسل، PNG أو JPEG، بحد أقصى 1 ميجابايت.',
    'الصورة الترويجية: 1024 × 500 بكسل، PNG أو JPEG، بحد أقصى 15 ميجابايت.',
    'لقطات الهاتف والتابلت: من صورتين إلى 8 لكل مجلد، بنسبة 9:16 أو 16:9، وبُعد لا يقل عن 320 بكسل.',
  ].join('\n');
  zip.file('README.txt', readme);
  zip.file('manifest.json', JSON.stringify({ format, assets: manifestAssets }, null, 2));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = safeFilePart(archiveTitle, 'google-play-assets');
  downloadFile(zipBlob, `${filename}-google-play-assets.zip`);
}
