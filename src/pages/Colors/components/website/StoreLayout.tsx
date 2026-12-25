import { useState } from "react";
import { ArrowUpLeft, Armchair, Coffee, Lamp, ShoppingBag, Speaker, Sparkles } from "lucide-react";
import { readableInk } from "../../colorUtils";
import { copy, STORE_PRODUCTS, type Lang } from "../../data";
import type { WebsiteTheme } from "../../websiteUtils";

type StoreVariant = "store" | "marketplace";
type Product = typeof STORE_PRODUCTS[number];

export function StoreLayout({ theme, lang, variant, direction }: { theme: WebsiteTheme; lang: Lang; variant: StoreVariant; direction?: "ltr" | "rtl" }) {
  const t = copy[lang];
  const [cartCount, setCartCount] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const name = (product: Product) => lang === "ar" ? product.nameAr : product.nameEn;
  const category = (product: Product) => lang === "ar" ? product.categoryAr : product.categoryEn;
  const productIcon = (id: string) => id === "lamp" ? Lamp : id === "chair" ? Armchair : id === "mug" ? Coffee : Speaker;
  const add = (id: string) => { setCartCount((count) => count + 1); setAddedId(id); };
  const header = <div className="store-nav"><div className="website-logo"><span data-color={theme.primary} style={{ backgroundColor: theme.primary }} /><b>NOVA</b></div><div className="website-links"><span>{t.websiteShopCategories}</span><span>{t.websiteFeatured}</span><span>{t.websiteAllProducts}</span></div><div className="store-cart"><ShoppingBag size={15} /><span>{t.websiteCart}</span><b aria-live="polite">{cartCount}</b></div></div>;
  const footer = <div className="website-footer"><span>© 2026 NOVA STORE</span><span>{t.websiteFooter}</span></div>;
  const renderProducts = (marketplace = false) => (
    <div className={`store-product-grid ${marketplace ? "marketplace-products" : ""}`}>
      {STORE_PRODUCTS.map((product) => {
        const Icon = productIcon(product.id);
        return <article className="store-product" key={product.id}><div className="store-product-art" data-color={product.color} style={{ backgroundColor: product.color, color: readableInk(product.color) }}><Icon size={29} />{product.id === "lamp" && <span>{t.websiteNewArrival}</span>}</div><span className="store-category">{category(product)}</span><h4>{name(product)}</h4><div className="store-product-bottom"><strong dir="ltr">{product.price}</strong><button type="button" onClick={() => add(product.id)}>{addedId === product.id ? t.websiteAdded : t.websiteAddToCart}</button></div></article>;
      })}
    </div>
  );

  if (variant === "marketplace") {
    return <div className="website-canvas store-canvas marketplace-canvas" dir={direction || (lang === "ar" ? "rtl" : "ltr")}><div className="store-announcement">{t.websiteFreeShipping}</div>{header}<div className="marketplace-layout"><aside className="marketplace-sidebar"><h4>{t.websiteShopCategories}</h4><div>{STORE_PRODUCTS.slice(0, 3).map((product) => <span key={product.id}>{category(product)}</span>)}</div><span className="marketplace-side-note"><Sparkles size={14} />{t.websiteMarketplaceBody}</span></aside><div className="marketplace-main"><div className="marketplace-banner"><span className="website-kicker">{t.websiteShopKicker}</span><h3>{t.websiteMarketplaceTitle}</h3><p>{t.websiteMarketplaceBody}</p><span className="website-primary-button">{t.websiteShopCta}<ArrowUpLeft size={13} /></span></div><div className="store-section-heading"><h4>{t.websiteAllProducts}</h4><span>{t.websiteFeatured}</span></div>{renderProducts(true)}</div></div>{footer}</div>;
  }

  return <div className="website-canvas store-canvas" dir={direction || (lang === "ar" ? "rtl" : "ltr")}><div className="store-announcement">{t.websiteFreeShipping}</div>{header}<div className="store-hero"><div><span className="website-kicker"><Sparkles size={12} />{t.websiteShopKicker}</span><h3>{t.websiteShopTitle}</h3><p>{t.websiteShopBody}</p><span className="website-primary-button">{t.websiteShopCta}<ArrowUpLeft size={13} /></span></div><div className="store-hero-art" aria-hidden="true"><ShoppingBag size={55} /><span>NOVA / SHOP</span></div></div><div className="store-section-heading"><h4>{t.websiteFeatured}</h4><span>{t.websiteAllProducts}</span></div>{renderProducts()}{footer}</div>;
}
