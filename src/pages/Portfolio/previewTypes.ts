import type { WebsiteTemplateId } from "../Colors/data";
import type { WebsiteMode } from "../Colors/websiteUtils";
import type { Lang } from "./data";

export type PreviewDirection = "ltr" | "rtl";
export interface PreviewAccessibility {
  accent: boolean;
  targets: boolean;
}
export interface PreviewDocumentOptions {
  palette: string[];
  template: WebsiteTemplateId;
  lang: Lang;
  mode: WebsiteMode;
  direction?: PreviewDirection;
  accessibility?: PreviewAccessibility;
}
