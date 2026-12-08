import type { CrmCatalog, CrmFormulas } from "./crm-catalog";
import { acCableKey, acProtection, alternativeBatteryBom, applyAutoRules, batteryVoltageRange, commercialOptions, gridProtection, hvBatteryCount, medicalLoad, panelSelection, pvDistribution, type CatalogItem, type CrmLine, type InverterOption, type MedicalInput } from "./crm-math";

export type QuoteSector = "residential" | "commercial" | "medical";
export interface QuoteInput {
  sector: QuoteSector; method: "bill" | "daily"; consumption: number; peak: number;
  nightPct: number; voltage: "HV" | "LV"; three: boolean; battery: string;
  inverter: string; panel: string; medical: MedicalInput; extras: Record<string, number>;
}
export const DEVICE_NAMES: Record<string, string> = { mri15: "رنين مغناطيسي MRI 1.5T", mri3: "رنين مغناطيسي MRI 3T", ct16: "أشعة مقطعية CT 16", ct64: "أشعة مقطعية CT 64", ct128: "أشعة مقطعية CT 128" };

export function catalogItems(c: CrmCatalog): CatalogItem[] {
  return Object.entries(c.ITEMS).map(([key, item]) => ({ ...item, key, price: c.ITEM_PRICES[key] ?? item.price, specs: Array.isArray(item.specs) ? item.specs.map(String) : [], active: true, kind: "item", auto_rules: c.AUTO_RULES[key] ?? [] }));
}
export function quoteLoads(c: CrmCatalog, input: QuoteInput) {
  if (!Number.isFinite(input.nightPct) || input.nightPct < 0 || input.nightPct > 100) throw new Error("نسبة الليل يجب أن تكون بين 0 و100%.");
  if (input.sector === "commercial" && (!(input.peak > 0) || !Number.isFinite(input.peak))) throw new Error("أدخل الحمل الأقصى بقيمة أكبر من صفر.");
  if (input.sector === "medical") {
    if (Object.values(input.medical.counts).some((v) => !Number.isInteger(v) || v < 0) || Object.values(input.medical.hours).some((v) => !Number.isFinite(v) || v < 0 || v > 24) || !Number.isFinite(input.medical.outageHours) || input.medical.outageHours < 0 || input.medical.outageHours > 24 || !Number.isFinite(input.medical.extraKw) || input.medical.extraKw < 0) throw new Error("راجع أعداد الأجهزة وساعاتها والحمل الإضافي.");
    const medical = medicalLoad(input.medical, c.FORMULAS.medical);
    return { daily: Math.max(medical.solarKwh, medical.backupKwh, 1), peak: medical.inverterKw, night: medical.nightPct, medical };
  }
  const daily = input.method === "bill" ? input.consumption / c.KWH_PRICE / c.FORMULAS.days : input.consumption;
  if (!(daily > 0) || !Number.isFinite(daily)) throw new Error("أدخل استهلاكاً صحيحاً أكبر من صفر.");
  return { daily, peak: input.sector === "residential" ? 0 : input.peak, night: input.nightPct, medical: null };
}
export function quoteOptions(c: CrmCatalog, input: QuoteInput): InverterOption[] {
  const load = quoteLoads(c, input);
  const f = panelFormulas(c.FORMULAS, input.panel);
  return commercialOptions(catalogItems(c), load.daily, load.peak, input.sector === "residential" ? false : input.three, f, input.sector === "residential" ? false : input.voltage === "HV")
    .filter((i) => input.sector !== "residential" || /^INV_[A-Z]+_(8|12)K_1P$/.test(i.key));
}
function panelFormulas(f: CrmFormulas, key: string): CrmFormulas {
  const watts = Number(key.match(/_(\d+)$/)?.[1]);
  return { ...f, panelW: watts > 0 ? watts : f.panelW };
}
export function buildCrmQuote(c: CrmCatalog, input: QuoteInput) {
  if (c.FORMULAS.mode !== "eq") throw new Error("تحول CRM إلى مسار المنظومات الجاهزة؛ يلزم تحديث مسار الحاسبة قبل إصدار العرض.");
  const items = catalogItems(c);
  const load = quoteLoads(c, input);
  const f = panelFormulas(c.FORMULAS, input.panel);
  const options = quoteOptions(c, input);
  const inv = options.find((i) => i.key === input.inverter) ?? (input.inverter ? undefined : options[0]);
  if (!inv) throw new Error("لا يوجد إنفرتر متوافق؛ عدّل الحمل أو الجهد وأعد الاختيار.");
  const pv = panelSelection(load.daily, inv, f);
  const distribution = pvDistribution(pv.panels, inv.hv ? "hv" : inv.three, inv.units, f, inv.key, f.panelW, inv.hv);
  if (!distribution.valid) throw new Error(distribution.reason);
  const lines: CrmLine[] = [];
  function add(key: string, qty: number) {
    if (!qty) return;
    const item = items.find((i) => i.key === key);
    if (!item) throw new Error(`الصنف ${key} غير متاح في CRM؛ لا يمكن إصدار عرض ناقص.`);
    if (!Number.isFinite(qty) || qty < 0) throw new Error("كمية غير صحيحة.");
    const existing = lines.find((line) => line.key === key);
    if (existing) existing.qty += qty;
    else lines.push({ key, name: item.name, unit: item.unit, price: item.price, qty, specs: item.specs, auto: false });
  }
  add(inv.key, inv.units);
  add(input.panel, pv.panels);
  const need = load.daily * load.night / 100 / f.dod;
  if (input.battery !== "none" && need > 0) {
    if (inv.hv) {
      const range = batteryVoltageRange(inv.key, items.find((i) => i.key === inv.key)?.specs ?? []);
      if (input.battery === "h112s") {
        const bat = hvBatteryCount(Math.ceil(need / f.batKwh - 1e-9), f, range);
        add("BAT_HITHIUM_16K_HV", bat.bat); add("ctrl_hithium_hv16", bat.bcu);
        add("ctrl_hithium_hv16_ebc", bat.ebc); add("bat_protect_dc1500_250a", bat.bdc);
      } else {
        const bom = alternativeBatteryBom(input.battery, need, f, range);
        if (!bom) throw new Error("البطارية المختارة لا تحقق حدود السعة؛ اختر نوعاً آخر.");
        for (const [key, qty] of bom) add(key, qty);
      }
    } else {
      const item = items.find((i) => i.key === input.battery);
      if (!item || /HV|هاي فولتج/.test(item.name)) throw new Error("اختر بطارية جهد منخفض متوافقة.");
      const capacity = /5\.12/.test(item.name) ? 5.12 : /16/.test(item.name) ? 16 : 0;
      if (!capacity) throw new Error("سعة البطارية غير معروفة في الكتالوج.");
      add(item.key, Math.max(1, Math.ceil(need / capacity - 1e-9)));
    }
  }
  const boxQty = Math.max(1, Math.ceil(distribution.strings / f.dcMaxLines));
  const boxLines = Math.ceil(distribution.strings / boxQty / f.dcStep) * f.dcStep;
  const dcKey = [`DCBOX_${inv.hv ? 1500 : 1000}_${boxLines}`, `DCBOX_1500_${boxLines}`, `DCBOX_1000_${boxLines}`].find((key) => c.ITEMS[key]);
  if (!dcKey) throw new Error("لا يوجد صندوق DC متوافق في الكتالوج.");
  add(dcKey, boxQty);
  add("cable_cu_1500v_6mm", distribution.strings * f.dcCablePerString);
  const ac = acProtection(items, [{ key: inv.key, qty: inv.units }], inv.three, f);
  if (!ac.item) throw new Error(`لا توجد لوحة AC مناسبة في CRM؛ التيار المطلوب ${Math.ceil(ac.reqMainA)}A.`);
  add(ac.item.key, 1);
  if (input.sector !== "residential") {
    const cable = acCableKey(inv.kw, inv.three, f);
    if (cable) add(cable, inv.units * f.acCablePerInv);
  }
  for (const [key, qty] of Object.entries(input.extras)) {
    if (qty > 0 && key !== "grid") add(key, qty);
  }
  if (input.extras['grid'] && inv.hv) {
    const grid = gridProtection(items, [{ key: inv.key, qty: inv.units }], f);
    if (!grid.item) throw new Error("لا توجد لوحة AC Protection Grid مناسبة لهذه المنظومة في CRM.");
    add(grid.item.key, 1);
  }
  const withAuto = applyAutoRules(lines, items, (i) => i.key, input.sector === "residential" ? "res" : "com");
  return { items: withAuto.map((item) => ({ ...item, total: item.qty * item.price })), total: withAuto.reduce((sum, item) => sum + item.qty * item.price, 0), load, inverter: inv, distribution, panels: pv.panels, updatedAt: c.updated_at };
}
export type CrmQuote = ReturnType<typeof buildCrmQuote>;