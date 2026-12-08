import type { SldParams } from "@/lib/sld-engine";

export const SLD_PANELS = [
  { model: "Suntech 720W", wp: 720, voc: 48.45, vmp: 40.45, isc: 18.83, imp: 17.81 },
  { model: "Suntech 595W", wp: 595, voc: 53.96, vmp: 45.53, isc: 13.97, imp: 13.07 },
];
export const SLD_INVERTERS = [
  { model: "Deye SUN-12K-SG04LP1-EU", kwac: 12, phase3: false, vmin: 150, vmax: 500, mppt: 2 },
  { model: "Deye SUN-12K-SG04LP3-EU", kwac: 12, phase3: true, vmin: 160, vmax: 800, mppt: 2 },
  { model: "Deye SUN-50K-SG01HP3-EU-BM3", kwac: 50, phase3: true, vmin: 200, vmax: 1000, mppt: 3 },
  { model: "Solis S6-EH3P50K-H(21A)", kwac: 50, phase3: true, vmin: 150, vmax: 1000, mppt: 4 },
  { model: "Solis S6-EH3P125K-H", kwac: 125, phase3: true, vmin: 150, vmax: 1000, mppt: 10 },
];
export type SystemInput = {
  project: string; panel: string; wp: number; voc: number; vmp: number; isc: number;
  panels: number; inverter: string; kw: number; inverters: number; phase3: boolean;
  vmin: number; vmax: number; mppt: number; mode: string;
  battery: string; batteryKwh: number; batteries: number; batteryV: number;
  batteryMaxA?: number;
};

/** Equal strings only; never silently omit panels or infer phase from power. */
export function systemSldParams(s: SystemInput): SldParams {
  if (!s.project.trim() || !s.panel.trim() || !s.inverter.trim() ||
    ![s.wp, s.voc, s.vmp, s.isc, s.kw, s.vmin, s.vmax].every((n) => Number.isFinite(n) && n > 0) ||
    ![s.panels, s.inverters, s.mppt].every((n) => Number.isInteger(n) && n > 0) ||
    s.vmp >= s.voc || s.vmin >= s.vmax) throw new Error("أكمل بيانات المكونات الكهربائية بقيم صحيحة من الكتالوج.");
  const hasBattery = Boolean(s.battery.trim() || s.batteryKwh || s.batteries || s.batteryV);
  if (hasBattery && (!s.battery.trim() || ![s.batteryKwh, s.batteryV].every((v) => Number.isFinite(v) && v > 0) || !Number.isInteger(s.batteries) || s.batteries <= 0))
    throw new Error("أكمل اسم التخزين وسعته وعدده وجهده الفعلي، أو اترك بيانات التخزين فارغة.");
  if (hasBattery && s.batteryMaxA !== undefined && (!Number.isFinite(s.batteryMaxA) || s.batteryMaxA <= 0))
    throw new Error("أدخل أقصى تيار شحن/تفريغ مستمر لكل انفرتر بالأمبير من الكتالوج، أو اتركه فارغاً للحساب التقديري.");
  const knownInverter = SLD_INVERTERS.find((inv) => inv.model === s.inverter);
  if (hasBattery && knownInverter) {
    const [minV, maxV] = s.inverter.includes("LP") ? [40, 60] : s.inverter.includes("125K") ? [300, 950] : s.inverter.startsWith("Solis") ? [150, 800] : [160, 800];
    if (minV !== undefined && maxV !== undefined && (s.batteryV < minV || s.batteryV > maxV))
      throw new Error(`جهد بنك البطاريات ${s.batteryV}V غير متوافق مع ${s.inverter}؛ نطاق البطارية ${minV}–${maxV}V. أدخل جهد البنك الفعلي من الكتالوج، وليس جهد وحدة منفردة، أو اختر انفرتر متوافقاً.`);
  }
  const acAmps = s.kw * s.inverters * 1000 / (s.phase3 ? 400 * Math.sqrt(3) : 230);
  if (acAmps * 1.25 > 800)
    throw new Error(`حماية خرج AC تحتاج ${Math.ceil(acAmps * 1.25)}A، أعلى من نطاق القواطع المقترحة 800A؛ راجع الفازات والقدرة والعدد مع المهندس.`);
  if (s.isc * 1.56 > 800)
    throw new Error("تيار القصر Isc للوح يتجاوز نطاق الحماية المقترحة؛ راجع القيمة بالأمبير من الكتالوج.");
  const batteryAmps = hasBattery ? (s.batteryMaxA !== undefined ? s.batteryMaxA * s.inverters : s.kw * s.inverters * 1000 / s.batteryV) : 0;
  if (batteryAmps * 1.25 > 800)
    throw new Error(`حماية بنك البطاريات تحتاج ${Math.ceil(batteryAmps * 1.25)}A، أعلى من نطاق القواطع المقترحة 800A. ${s.batteryMaxA === undefined ? "الحساب تقديري من القدرة والجهد؛ أدخل أقصى تيار شحن/تفريغ مستمر لكل انفرتر من الكتالوج." : "يلزم تصميم حماية خاص ومراجعة توزيع مداخل البطاريات مع المهندس."}`);
  // 15% preliminary voltage headroom; final cold-temperature check remains mandatory.
  const maxSeries = Math.floor(s.vmax / (s.voc * 1.15));
  const minSeries = Math.ceil(s.vmin / s.vmp);
  let perStr = 0;
  for (let n = Math.min(maxSeries, s.panels); n >= minSeries; n--) {
    if (s.panels % n === 0 && (s.panels / n) % s.inverters === 0 && s.panels / n <= s.mppt * s.inverters) { perStr = n; break; }
  }
  if (!perStr) throw new Error("عدد الألواح لا يسمح بتوزيع متساوٍ ضمن حدود الجهد ومدخل واحد لكل MPPT؛ راجع عدد الألواح أو الانفرترات.");
  return {
    project: s.project.trim(), panel: { model: s.panel, wp: s.wp, voc: s.voc, vmp: s.vmp, isc: s.isc },
    inv: { model: s.inverter, kwac: s.kw, vmin: s.vmin, vmax: s.vmax, ...(hasBattery ? { vbat: s.batteryV, ...(s.batteryMaxA !== undefined ? { batteryMaxA: s.batteryMaxA } : {}) } : {}) },
    bat: { model: s.battery, kwh: s.batteryKwh }, nPan: s.panels, nInv: s.inverters, nBat: s.batteries,
    phase3: s.phase3, sysMode: s.mode, mppt: s.mppt * s.inverters,
    nStr: s.panels / perStr, perStr, strVoc: s.voc * perStr, strVmp: s.vmp * perStr,
    kWp: s.panels * s.wp / 1000,
    preliminary: true,
    quote_items: [
      { key: "panel:custom", name: s.panel, qty: s.panels },
      { key: "inverter:custom", name: s.inverter, qty: s.inverters },
      ...(hasBattery ? [{ key: "battery:custom", name: s.battery, qty: s.batteries }] : []),
      { key: `dc:${s.panels / perStr}`, name: `لوحة حماية DC ${s.panels / perStr} خط (مقترحة)`, qty: 1 },
      { key: s.phase3 ? "ac:3" : "ac:1", name: "لوحة حماية AC (مقترحة)", qty: 1 },
      { key: "earth:main", name: "التأريض (مقترح)", qty: 1 },
      ...(hasBattery ? [{ key: "bat:box", name: "حماية البطاريات (مقترحة)", qty: 1 }] : []),
    ],
  };
}