// تحميل مسبق فوري للصور الخفيفة المستخدمة في الشاشات الأولى،
// حتى تظهر بطاقات نوع المشروع وبطاقات الخدمات بصورها بلا أي انتظار.
import { warmVideos } from "@/lib/video-source";
import residentialImageAsset from "@/assets/actes-residential.webp.asset.json";
const residentialImage = residentialImageAsset.url;
import commercialImageAsset from "@/assets/actes-commercial.webp.asset.json";
const commercialImage = commercialImageAsset.url;
import industrialImageAsset from "@/assets/actes-industrial.webp.asset.json";
const industrialImage = industrialImageAsset.url;
import agricultureImageAsset from "@/assets/actes-agriculture.webp.asset.json";
const agricultureImage = agricultureImageAsset.url;
import cardQuoteAsset from "@/assets/card-quote.webp.asset.json";
const cardQuote = cardQuoteAsset.url;
import cardEnergyAsset from "@/assets/card-energy.webp.asset.json";
const cardEnergy = cardEnergyAsset.url;
import cardSupportAsset from "@/assets/card-support.webp.asset.json";
const cardSupport = cardSupportAsset.url;
import cardProductsAsset from "@/assets/card-products.webp.asset.json";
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
import p2Asset from "@/assets/products/p2.webp.asset.json";
const p2 = p2Asset.url;
import p3Asset from "@/assets/products/p3.webp.asset.json";
const p3 = p3Asset.url;
import p4Asset from "@/assets/products/p4.webp.asset.json";
const p4 = p4Asset.url;
import p8Asset from "@/assets/products/p8.webp.asset.json";
const p8 = p8Asset.url;
import p9Asset from "@/assets/products/p9.webp.asset.json";
const p9 = p9Asset.url;
import p10Asset from "@/assets/products/p10.webp.asset.json";
const p10 = p10Asset.url;
import p11Asset from "@/assets/products/p11.webp.asset.json";
const p11 = p11Asset.url;
import p12Asset from "@/assets/products/p12.webp.asset.json";
const p12 = p12Asset.url;
import p13Asset from "@/assets/products/p13.webp.asset.json";
const p13 = p13Asset.url;
import p14Asset from "@/assets/products/p14.webp.asset.json";
const p14 = p14Asset.url;
import p15Asset from "@/assets/products/p15.webp.asset.json";
const p15 = p15Asset.url;
import p16Asset from "@/assets/products/p16.webp.asset.json";
const p16 = p16Asset.url;
import p17Asset from "@/assets/products/p17.webp.asset.json";
const p17 = p17Asset.url;
import p18Asset from "@/assets/products/p18.webp.asset.json";
const p18 = p18Asset.url;
import p19Asset from "@/assets/products/p19.webp.asset.json";
const p19 = p19Asset.url;
import p20Asset from "@/assets/products/p20.webp.asset.json";
const p20 = p20Asset.url;
import p21Asset from "@/assets/products/p21.webp.asset.json";
const p21 = p21Asset.url;

// الترتيب بالأولوية: صورة الغلاف وشريط الوكلاء أولاً، ثم صور شاشة نوع المشروع وبطاقات الشاشة الرئيسية،
// ثم صور المنتجات (خفيفة WebP) حتى تظهر شاشات المنتجات وطلب صنف محدد فوراً.
const IMAGES = [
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
  p2, p3, p4, p8, p9, p10, p11, p12, p13, p14, p15, p16, p17, p18, p19, p20, p21,
];

// صور شاشات الأصناف والبوت (من public/media — كلها WebP خفيفة الآن)
const PUBLIC_IMAGES = [
  "/__l5e/assets-v1/85bb87a0-351f-458d-9edf-cbd7d58b129d/suntech-595w.webp",
  "/__l5e/assets-v1/2af185a3-5896-488b-a07b-446a5c1c7907/suntech-720w.webp",
  "/__l5e/assets-v1/51823b58-f5a4-4d91-a2aa-104d3678171a/lipower-1.6kw-12v.webp",
  "/__l5e/assets-v1/fb5dc666-9caa-415b-9237-7f414e557488/lipower-6.2kw-48v.webp",
  "/__l5e/assets-v1/ba42d810-6d35-4bb7-a156-f9e5e4b4964c/deye-8kw-1ph.webp",
  "/__l5e/assets-v1/47806cbb-06d5-4a03-9297-b0a8e24385bc/deye-12kw-1ph.webp",
  "/__l5e/assets-v1/c9ba28d3-44dc-4d46-a3a9-4fab29dd611e/deye-16kw-1ph.webp",
  "/__l5e/assets-v1/caccaafc-5ac7-4c99-9fc1-4756a9c514d3/deye-12kw-3ph.webp",
  "/__l5e/assets-v1/165395c6-938d-4b36-b139-8734be204091/deye-16kw-3ph.webp",
  "/__l5e/assets-v1/5f4be03e-b91e-42d4-890f-ee8b3eae326d/deye-20kw-3ph.webp",
  "/__l5e/assets-v1/facf637f-80b5-4c61-b48a-1f0c489c0181/deye-50kw-3ph.webp",
  "/__l5e/assets-v1/f469c2c6-1f10-4cd5-add6-c054e238f27a/deye-80kw-3ph.webp",
  "/__l5e/assets-v1/31e60084-1474-4d21-b9cc-03b3f947cd4a/solis-50kw-3ph.webp",
  "/__l5e/assets-v1/acda9f74-daf9-48d0-8ec2-1e03ac5bc665/solis-125kw-3ph.webp",
  "/__l5e/assets-v1/f5eaf106-1e6c-4bbc-9cda-d5c49902a7fd/battery-pylontech-12v-100ah.webp",
  "/__l5e/assets-v1/0b60dc38-8542-402c-8551-333789f86cc8/battery-pylontech-12v-200ah.webp",
  "/__l5e/assets-v1/5070a7b8-7738-4476-81c9-8d4a7d567d5f/battery-hithium-12v-314ah.webp",
  "/__l5e/assets-v1/b3747e59-ed94-4016-98cd-29a2c78b2efe/battery-pylontech-uf5000-5.12kwh.webp",
  "/__l5e/assets-v1/d008110a-2639-46aa-9c05-67a405c3b45f/battery-pylontech-fidus-16kwh.webp",
  "/__l5e/assets-v1/62612b70-fe21-48b4-8659-d53ff8226ac1/battery-hithium-legnd-16kwh.webp",
  "/__l5e/assets-v1/0178a021-d0e5-42dd-b4df-af8d26eddaae/actes-112kwh-heroee.webp",
  "/__l5e/assets-v1/63ac5256-586d-4cbd-9fff-c8f1d7e735d8/actes-313kwh-pylontech.webp",
  "/__l5e/assets-v1/6471621e-f837-4d35-9e80-3feb613eb6fa/actes-104kwh-powercube-m1.webp",
  "/__l5e/assets-v1/0c4e719a-e8aa-4a9b-9a57-1574bf79829e/actes-61-5kwh-powercube.webp",
];

// فيديوهات المعرض: تُجهَّز في ذاكرة المتصفح الدائمة وقت الفراغ،
// فتنطلق فوراً عند فتح أي منتج (تبقى بجودتها الأصلية 1080p بلا أي ضغط).
const SHOWROOM_VIDEOS = [
  "/__l5e/assets-v1/0e226caa-de7e-4c15-8654-0f6a62bef55d/deye-sun-3-6k-sg04lp1.mp4",
  "/__l5e/assets-v1/91be6b56-04ff-40d5-8509-33c7928e61cc/deye-sun-7-6-12k-sg02lp1.mp4",
  "/__l5e/assets-v1/9a1a6556-34ab-431c-8a4d-090b1811ba33/deye-sun-14-20k-sg05lp3.mp4",
  "/__l5e/assets-v1/14d0cf59-e0dd-44b0-aa1b-d9127172b047/deye-sun-29-9-50k-sg01hp3.mp4",
  "/__l5e/assets-v1/ed66fb23-6155-4886-aec8-7045b786b716/deye-sun-60-80k-sg02hp3.mp4",
  "/__l5e/assets-v1/3b6018b4-fa58-48cd-a287-8326149af107/solis-s6-eh2p-5-8k.mp4",
  "/__l5e/assets-v1/ad2c42f6-67ac-4fce-b079-9bc16886982e/solis-s6-eh3p-12-20k-h.mp4",
  "/__l5e/assets-v1/8bd25860-a1a5-4b41-9137-40cac503c2e8/solis-s6-eh3p-29-9-50k-h.mp4",
  "/__l5e/assets-v1/10c20e69-0c5e-44e0-a4dd-1bff435e6055/solis-s6-eh3p-75-125k.mp4",
  "/__l5e/assets-v1/65d0aea2-45b2-48cd-800d-c7b4069f4d2f/lipower-2012emh.mp4",
  "/__l5e/assets-v1/8aca4b3a-2b6c-484c-859a-352f6f247d14/lipower-bz4024smhgw.mp4",
  "/__l5e/assets-v1/edcc599d-b7e9-48dc-ac3f-d704fb07a7f6/lipower-bz6248smh.mp4",
  "/__l5e/assets-v1/a1658340-eae0-4bd4-abc1-ec27570cdc55/pylontech-uf5000.mp4",
  "/__l5e/assets-v1/8591e589-8b30-4295-b890-ff293cc46b63/pylontech-rv12100ch.mp4",
  "/__l5e/assets-v1/b6ea024a-dbed-4efe-9d0d-a7e81f1dba24/pylontech-rv12200.mp4",
  "/videos/pylontech-rv12314.mp4",
  "/__l5e/assets-v1/b515b160-747a-433e-8ab3-efc7b2a37151/pylontech-fidus-battery-plus.mp4",
  "/__l5e/assets-v1/f54db774-92b0-42d9-8dac-8edcc34c9463/pylontech-optimus-a300-hy.mp4",
  "/__l5e/assets-v1/2822b96d-adfa-407b-bf00-27d0a3af23a5/pylontech-optimus-l260-hy.mp4",
  "/__l5e/assets-v1/ef4a22ed-69c9-4f0b-866e-61235412888f/pylontech-powercube-m1c.mp4",
  "/__l5e/assets-v1/22b2b44a-5873-4537-8219-138792db9b00/pylontech-powercube-m5a.mp4",
  "/videos/hithium-heroee-maxpower-16.mp4",
  "/videos/suntech-stp595s-c72-nsh.mp4",
  "/videos/suntech-stp720s-d66-nsh.mp4",
];

let done = false;

/** يحمّل الصور في ذاكرة المتصفح مرة واحدة فور بدء التطبيق، ويجهّز فيديوهات المعرض في الخلفية. */
export function preloadAppImages() {
  if (done || typeof window === "undefined") return;
  done = true;
  for (const src of [...IMAGES, ...PUBLIC_IMAGES]) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    void img.decode?.().catch(() => {});
  }
  // تجهيز الفيديوهات بعد اكتمال تحميل الصفحة حتى لا تنافس الصور على الإنترنت.
  const start = () => warmVideos(SHOWROOM_VIDEOS);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
