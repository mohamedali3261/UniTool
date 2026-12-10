import { PRINT_TEMPLATES } from './print';
import type { DesignTemplate } from './types';

import { promoDiscount50 } from './promoDiscount50';
import { promoPriceTag } from './promoPriceTag';
import { promoNeonFlash } from './promoNeonFlash';
import { promoFlashFriday } from './promoFlashFriday';

import { socialStorySale } from './socialStorySale';
import { socialLaunchPost } from './socialLaunchPost';
import { socialGradientDrop } from './socialGradientDrop';
import { socialMinimalCoffee } from './socialMinimalCoffee';

import { quoteMidnight } from './quoteMidnight';
import { quoteGoldenFrame } from './quoteGoldenFrame';
import { quoteNeonDream } from './quoteNeonDream';

import { youtubeThumbTips } from './youtubeThumbTips';
import { youtubeNeonGaming } from './youtubeNeonGaming';
import { youtubeTechReview } from './youtubeTechReview';

import { eventWebinar } from './eventWebinar';
import { eventPlayBanner } from './eventPlayBanner';
import { eventNeonFestival } from './eventNeonFestival';
import { eventWeddingElegance } from './eventWeddingElegance';

import { gpIconGradientA } from './gpIconGradientA';
import { gpFeatureNeonLaunch } from './gpFeatureNeonLaunch';
import { gpPhoneDashboard } from './gpPhoneDashboard';
import { gpPhoneLandscape } from './gpPhoneLandscape';
import { gpFoldableSquare } from './gpFoldableSquare';
import { gpFoldableLandscape43 } from './gpFoldableLandscape43';
import { gpFoldableOuter1016 } from './gpFoldableOuter1016';

export * from './types';

export const TEMPLATE_CATALOG: DesignTemplate[] = [
  ...PRINT_TEMPLATES,
  promoDiscount50,
  promoPriceTag,
  promoNeonFlash,
  promoFlashFriday,

  socialStorySale,
  socialLaunchPost,
  socialGradientDrop,
  socialMinimalCoffee,

  quoteMidnight,
  quoteGoldenFrame,
  quoteNeonDream,

  youtubeThumbTips,
  youtubeNeonGaming,
  youtubeTechReview,

  eventWebinar,
  eventPlayBanner,
  eventNeonFestival,
  eventWeddingElegance,

  // One clean, editable starter per required Google Play dimension/aspect ratio.
  gpIconGradientA,
  gpFeatureNeonLaunch,
  gpPhoneDashboard,
  gpPhoneLandscape,
  gpFoldableSquare,
  gpFoldableLandscape43,
  gpFoldableOuter1016
];
