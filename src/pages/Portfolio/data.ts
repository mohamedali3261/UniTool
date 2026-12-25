export type Lang = "ar" | "en";

export interface PortfolioProject {
  id: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  href: string;
  icon: "layers" | "palette" | "shapes" | "type" | "film" | "file";
  tags: string[];
}

export const PROJECTS: PortfolioProject[] = [
  { id: "unitool", titleEn: "UniTool Workspace", titleAr: "منصة UniTool", descriptionEn: "An all-in-one workspace for PDFs, media, and creative tools.", descriptionAr: "مساحة متكاملة لأدوات PDF والوسائط والأدوات الإبداعية.", href: "/index.html", icon: "layers", tags: ["React", "TypeScript"] },
  { id: "colors", titleEn: "Color Studio", titleAr: "استوديو الألوان", descriptionEn: "Curated website palettes, WCAG contrast, and live website previews.", descriptionAr: "باليتات مواقع موثقة، فحص WCAG، ومعاينات مواقع حية.", href: "/colors.html", icon: "palette", tags: ["Design Systems", "WCAG"] },
  { id: "svg", titleEn: "SVG Playground", titleAr: "ملعب SVG", descriptionEn: "A browser-based vector drawing and motion playground.", descriptionAr: "مساحة رسوم متجهية وحركة تعمل داخل المتصفح.", href: "/unitool-svg.html", icon: "shapes", tags: ["SVG", "Motion"] },
  { id: "fonts", titleEn: "Font Lab", titleAr: "معمل الخطوط", descriptionEn: "Arabic and Latin font editing, metrics, and export.", descriptionAr: "تحرير الخطوط العربية واللاتينية والقياسات والتصدير.", href: "/font-lab/", icon: "type", tags: ["Typography", "Fonts"] },
  { id: "video", titleEn: "Video Studio", titleAr: "استوديو الفيديو", descriptionEn: "Browser-based editing, timelines, and video export.", descriptionAr: "مونتاج وتايم لاين وتصدير فيديو من المتصفح.", href: "/video-studio.html", icon: "film", tags: ["Video", "Editor"] },
  { id: "cv", titleEn: "CV Studio", titleAr: "ستوديو السيرة", descriptionEn: "Interactive CV and cover letter builder with crisp exports.", descriptionAr: "بناء سيرة ذاتية وخطاب تقديم تفاعلي بتصدير واضح.", href: "/cv-studio/", icon: "file", tags: ["PDF", "UI/UX"] },
];

export const copy = {
  en: {
    pageTitle: "Engineer Mohamed Ali — Portfolio",
    navHome: "Home", navProjects: "Projects", navAbout: "About", navPreview: "Preview Lab", navContact: "Contact",
    navMenu: "Open menu", navClose: "Close menu", navLanguage: "Switch language", navTheme: "Toggle color mode",
    heroEyebrow: "ENGINEER MOHAMED ALI · PORTFOLIO",
    heroTitle: "I build digital products",
    heroAccent: "that feel effortless.",
    heroDescription: "Software and product engineer crafting browser-based tools, thoughtful interfaces, and design systems that work beautifully.",
    heroPrimary: "Explore projects", heroSecondary: "Let's work together", heroAvailable: "Available for new ideas",
    heroCardLabel: "CURRENT FOCUS", heroCardTitle: "Build. Test. Refine.", heroCardBody: "From a rough idea to a polished, usable product.", heroCodeLabel: "mohamed-ali.ts",
    heroStatProducts: "products", heroStatLanguages: "languages", heroStatBrowser: "browser-based",
    paletteTitle: "Live palette", paletteDescription: "Choose a documented website palette, edit any color, and hover a swatch to copy its HEX code.", primaryColor: "Primary", secondaryColor: "Secondary", accentColor: "Accent", colorLabel: "Color", openColorStudio: "Open Color Studio",
    projectsEyebrow: "SELECTED WORK", projectsTitle: "Products with purpose.", projectsDescription: "A selection of tools and experiments built for real workflows.", viewProject: "Open project",
    aboutEyebrow: "ABOUT ME", aboutTitle: "Engineer by trade. Designer at heart.", aboutDescription: "I enjoy turning complex problems into simple, useful experiences — from the first sketch to the final interaction.",
    aboutCardOneTitle: "Product engineering", aboutCardOneBody: "Robust React and TypeScript products that run smoothly in the browser.", aboutCardTwoTitle: "Interface design", aboutCardTwoBody: "Clear hierarchy, purposeful motion, and interfaces people enjoy using.", aboutCardThreeTitle: "Design systems", aboutCardThreeBody: "Reusable color, type, and component systems that keep products consistent.",
    previewLabEyebrow: "INTERACTIVE PREVIEW LAB", previewLabTitle: "Your palette. Your website. Live.", previewLabDescription: "Resize the viewport, switch templates, compare modes, and take the preview with you.", openPreviewPage: "Open full preview page",
    viewportLabel: "Viewport width", compareLabel: "Compare light / dark", compareOn: "Exit comparison", compareOff: "Compare modes", downloadHtml: "Download HTML", copyShareLink: "Copy share link", shareCopied: "Share link copied", htmlDownloaded: "Preview HTML downloaded",
    accessibilityTitle: "Palette accessibility", rtlPreview: "Preview RTL", ltrPreview: "Preview LTR", interactiveHint: "Store templates include a working demo cart inside the preview.",
    contactEyebrow: "LET'S TALK", contactTitle: "Have an idea? Let's make it real.", contactDescription: "Explore the work, find a tool, or start a conversation about your next product.", contactGithub: "Visit GitHub", contactUniTool: "Explore UniTool", contactNote: "Built with care by Engineer Mohamed Ali.",
    footerText: "Engineer Mohamed Ali · Portfolio", footerTop: "Back to top",
  },
  ar: {
    pageTitle: "مهندس محمد علي — بروفايل",
    navHome: "الرئيسية", navProjects: "المشاريع", navAbout: "عنّي", navPreview: "معمل المعاينة", navContact: "تواصل",
    navMenu: "افتح القائمة", navClose: "أغلق القائمة", navLanguage: "تبديل اللغة", navTheme: "تبديل المظهر",
    heroEyebrow: "مهندس محمد علي · بروفايل",
    heroTitle: "أبني منتجات رقمية",
    heroAccent: "تكون سهلة الاستخدام.",
    heroDescription: "مهندس برمجيات ومنتجات أصنع أدوات تعمل داخل المتصفح وواجهات مدروسة وأنظمة تصميم تشتغل باحتراف.",
    heroPrimary: "استكشف المشاريع", heroSecondary: "خلّينا نشتغل معاً", heroAvailable: "متاح لأفكار جديدة",
    heroCardLabel: "التركيز الحالي", heroCardTitle: "ابنِ. اختبر. حسّن.", heroCardBody: "من الفكرة الأولية لمنتج متكامل وسهل الاستخدام.", heroCodeLabel: "mohamed-ali.ts",
    heroStatProducts: "منتج", heroStatLanguages: "لغات", heroStatBrowser: "تعمل من المتصفح",
    paletteTitle: "ألوان مباشرة", paletteDescription: "اختار باليت موثقة من موقع مشهور، عدّل أي لون، ومرّر على أي swatch وانسخ كود HEX.", primaryColor: "أساسي", secondaryColor: "ثانوي", accentColor: "تمييز", colorLabel: "لون", openColorStudio: "افتح استوديو الألوان",
    projectsEyebrow: "أعمال مختارة", projectsTitle: "منتجات ليها هدف.", projectsDescription: "مجموعة من الأدوات والتجارب المبنية لسير عمل حقيقية.", viewProject: "افتح المشروع",
    aboutEyebrow: "عنّي", aboutTitle: "مهندس بالمهنة. ومصمم بالقلب.", aboutDescription: "بحب أحوّل المشكلات المعقدة لتجارب بسيطة ومفيدة — من أول رسمة لنهاية التفاعل.",
    aboutCardOneTitle: "هندس منتجات", aboutCardOneBody: "منتجات React وTypeScript قوية تشتغل بسلاسة داخل المتصفح.", aboutCardTwoTitle: "تصميم واجهات", aboutCardTwoBody: "تسلسل واضح وحركة مدروسة وواجهات الناس تستمتع باستخدامها.", aboutCardThreeTitle: "أنظمة تصميم", aboutCardThreeBody: "ألوان وخطوط ومكونات قابلة لإعادة الاستخدام تحافظ على اتساق المنتجات.",
    previewLabEyebrow: "معمل المعاينة التفاعلي", previewLabTitle: "ألوانك. موقعك. مباشرة.", previewLabDescription: "بدّل حجم الشاشة والقوالب وقارن الأوضاع وخذ المعاينة معاك.", openPreviewPage: "افتح صفحة المعاينة كاملة",
    viewportLabel: "عرض الشاشة", compareLabel: "مقارنة نهاري / ليلي", compareOn: "إلغاء المقارنة", compareOff: "قارن الأوضاع", downloadHtml: "نزّل HTML", copyShareLink: "انسخ رابط المشاركة", shareCopied: "تم نسخ رابط المشاركة", htmlDownloaded: "تم تنزيل HTML للمعاينة",
    accessibilityTitle: "تباين الألوان", rtlPreview: "معاينة RTL", ltrPreview: "معاينة LTR", interactiveHint: "قوالب المتاجر فيها سلة تجريبية شغال داخل المعاينة.",
    contactEyebrow: "خلّينا نتكلم", contactTitle: "عندك فكرة؟ خلّينا نفعلها.", contactDescription: "استكشف الأعمال أو جرب الأدوات أو ابدأ حديث عن منتجك القادم.", contactGithub: "زر GitHub", contactUniTool: "استكشف UniTool", contactNote: "مصمم بعناية بواسطة مهندس محمد علي.",
    footerText: "مهندس محمد علي · بروفايل", footerTop: "العودة للأعلى",
  },
} as const;
