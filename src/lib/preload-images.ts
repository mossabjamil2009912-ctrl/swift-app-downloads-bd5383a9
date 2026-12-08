// تحميل مسبق فوري للصور الخفيفة المستخدمة في الشاشات الأولى،
// حتى تظهر بطاقات نوع المشروع وبطاقات الخدمات بصورها بلا أي انتظار.
import residentialImageAsset from "@/assets/actes-residential.webp.asset.json";
const residentialImage = residentialImageAsset.url;
import commercialImageAsset from "@/assets/actes-commercial.webp.asset.json";
const commercialImage = commercialImageAsset.url;
import industrialImageAsset from "@/assets/actes-industrial.webp.asset.json";
const industrialImage = industrialImageAsset.url;
import agricultureImageAsset from "@/assets/actes-agriculture.webp.asset.json";
const agricultureImage = agricultureImageAsset.url;
import cardQuoteAsset from "@/assets/card-quote-actes.webp.asset.json";
const cardQuote = cardQuoteAsset.url;
import cardEnergyAsset from "@/assets/card-energy-actes.webp.asset.json";
const cardEnergy = cardEnergyAsset.url;
import cardSupportAsset from "@/assets/card-support-actes.webp.asset.json";
const cardSupport = cardSupportAsset.url;
import cardProductsAsset from "@/assets/card-products-actes.webp.asset.json";
const cardProducts = cardProductsAsset.url;
import actesLogoAsset from "@/assets/actes-logo-full.webp.asset.json";
const actesLogo = actesLogoAsset.url;
import homeHeroAsset from "@/assets/actes-home-hero.webp.asset.json";
const homeHero = homeHeroAsset.url;
import partnersStripAsset from "@/assets/partners-strip.webp.asset.json";
const partnersStrip = partnersStripAsset.url;
import startBgDesktopAsset from "@/assets/start-bg-desktop.webp.asset.json";
const startBgDesktop = startBgDesktopAsset.url;
import startBgMobileAsset from "@/assets/start-bg-mobile.webp.asset.json";
const startBgMobile = startBgMobileAsset.url;
// الترتيب بالأولوية: صورة الغلاف وشريط الوكلاء أولاً، ثم صور شاشة نوع المشروع وبطاقات الشاشة الرئيسية،
// ثم صور المنتجات (خفيفة WebP) حتى تظهر شاشات المنتجات وطلب صنف محدد فوراً.
export const FIRST_SCREEN_IMAGES = [
  homeHero,
  partnersStrip,
  startBgDesktop,
  startBgMobile,
  residentialImage,
  commercialImage,
  industrialImage,
  agricultureImage,
  cardQuote,
  cardEnergy,
  cardSupport,
  cardProducts,
  actesLogo,
];

let done = false;

/** يجهّز صور الشاشات الأولى فقط؛ صور المنتجات والفيديو تُحمّل عند ظهورها أو فتحها. */
export function preloadAppImages() {
  if (done || typeof window === "undefined") return;
  done = true;
  for (const src of FIRST_SCREEN_IMAGES) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
  }
}
