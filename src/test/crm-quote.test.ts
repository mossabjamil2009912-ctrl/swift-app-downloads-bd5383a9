import { describe, expect, it } from "vitest";
import fixture from "./fixtures/crm-catalog.json";
import { CRM_REFRESH_MS, RESIDENTIAL_BATTERIES, VOLTAGE_ORDER, crmCatalogSchema } from "@/lib/crm-catalog";
import { buildCrmQuote, quoteLoads, quoteOptions, type QuoteInput } from "@/lib/crm-quote";
import { applyAutoRules } from "@/lib/crm-math";

const catalog = crmCatalogSchema.parse(fixture);
const base: QuoteInput = { sector: "residential", method: "daily", consumption: 20, peak: 0, nightPct: 50, voltage: "LV", three: false, battery: "BAT_UF5000", inverter: "INV_DEYE_8K_1P", panel: "PV_SUNTECH_720", medical: { counts: {}, hours: {}, extraKw: 0, outageHours: 8, goal: "full" }, extras: {} };

describe("live ACTES CRM quotation rules", () => {
  it("converts bills with the live kWh price and days, not old defaults", () => {
    expect(quoteLoads(catalog, { ...base, method: "bill", consumption: 174000 }).daily).toBe(20);
    expect(quoteLoads({ ...catalog, KWH_PRICE: 580 }, { ...base, method: "bill", consumption: 174000 }).daily).toBe(10);
  });
  it("keeps both 5.12 and 16 kWh options regardless of battery count", () => {
    expect(RESIDENTIAL_BATTERIES).toEqual([5.12, 16]);
    const high = { ...base, consumption: 100, nightPct: 70, inverter: "" };
    expect(buildCrmQuote(catalog, high).items.find((i) => i.key === "BAT_UF5000")?.qty).toBe(14);
    expect(buildCrmQuote(catalog, { ...high, battery: "BAT_HITHIUM_16K_LV" }).items.find((i) => i.key === "BAT_HITHIUM_16K_LV")?.qty).toBe(5);
  });
  it("offers HV before LV", () => { expect(VOLTAGE_ORDER).toEqual(["HV", "LV"]); });
  it("refreshes the live catalog every minute", () => { expect(CRM_REFRESH_MS).toBe(60_000); });
  it("uses the actual CRM string solver, live prices and automatic installation rules", () => {
    const q = buildCrmQuote(catalog, base);
    expect(q.panels).toBe(6);
    expect(q.distribution.valid).toBe(true);
    expect(q.distribution.strings).toBe(1);
    expect(q.items.find((i) => i.key === "BAT_UF5000")?.qty).toBe(2);
    expect(q.items.find((i) => i.key === "ITEM_MX0QUSEV")?.total).toBe(150);
    expect(q.total).toBe(3744);
  });
  it("updates totals immediately when a CRM selling price changes", () => {
    const changed = { ...catalog, ITEM_PRICES: { ...catalog.ITEM_PRICES, PV_SUNTECH_720: 140 } };
    expect(buildCrmQuote(changed, base).total).toBe(3804);
  });
  it("updates panel sizing when live sunlight changes", () => {
    const changed = { ...catalog, FORMULAS: { ...catalog.FORMULAS, sun: 4 } };
    expect(buildCrmQuote(changed, base).panels).toBe(7);
  });
  it("maps medical operating and standby loads exactly through the CRM safety factor", () => {
    const loads = quoteLoads(catalog, { ...base, sector: "medical", medical: { ...base.medical, counts: { ct16: 1 }, hours: { ct16: 10 } } });
    expect(loads.medical).toEqual({ peakKw: 60, inverterKw: 75, dailyKwh: 206, solarKwh: 206, backupKwh: 120, nightPct: 50 });
    expect(loads.daily).toBe(206);
    expect(loads.peak).toBe(75);
  });
  it("applies live medical formulas to a new device added by CRM", () => {
    const changed = { ...catalog, FORMULAS: { ...catalog.FORMULAS, medical: { ...catalog.FORMULAS.medical, devices: { ...catalog.FORMULAS.medical.devices, new_device: { peak: 10, avg: 4, standby: 1, hours: 8 } } } } };
    const load = quoteLoads(changed, { ...base, sector: "medical", medical: { ...base.medical, counts: { new_device: 1 } } });
    expect(load.daily).toBe(48);
    expect(load.peak).toBe(12.5);
  });
  it("rejects invalid medical hours, peak loads and night shares", () => {
    expect(() => quoteLoads(catalog, { ...base, nightPct: 101 })).toThrow();
    expect(() => quoteLoads(catalog, { ...base, sector: "commercial", peak: 0 })).toThrow();
    expect(() => quoteLoads(catalog, { ...base, sector: "medical", medical: { ...base.medical, hours: { ct16: 25 } } })).toThrow();
  });
  it("sizes HV batteries/controllers and commercial AC cable from CRM", () => {
    const q = buildCrmQuote(catalog, { ...base, sector: "commercial", consumption: 200, peak: 45, voltage: "HV", three: true, battery: "h112s", inverter: "INV_DEYE_50K_3P_HV" });
    expect(q.panels).toBe(51);
    expect(q.items.find((i) => i.key === "BAT_HITHIUM_16K_HV")?.qty).toBe(7);
    expect(q.items.find((i) => i.key === "AC_CABLE_4x35")?.qty).toBe(4);
    expect(q.total).toBe(28467);
  });
  it("keeps grid protection optional and adds selected extras at live prices", () => {
    const q = buildCrmQuote(catalog, base);
    expect(q.items.some((i) => i.key.startsWith("grid_"))).toBe(false);
    const added = buildCrmQuote(catalog, { ...base, extras: { EXT_GND_SET: 1 } });
    expect(added.items.find((i) => i.key === "EXT_GND_SET")?.qty).toBe(1);
    expect(added.total - q.total).toBe(catalog.ITEM_PRICES['EXT_GND_SET']);
  });
  it("rejects invalid or removed equipment rather than creating an incomplete quote", () => {
    expect(() => quoteLoads(catalog, { ...base, consumption: 0 })).toThrow();
    expect(quoteOptions(catalog, { ...base, sector: "commercial", peak: 10000 }).length).toBe(0);
    expect(() => buildCrmQuote(catalog, { ...base, inverter: "removed" })).toThrow();
  });
  it("uses exact multiple-inverter installation and accessory quantity formulas", () => {
    const inv = { key: "INV_DEYE_8K_1P", name: "إنفرتر 8 كيلو", qty: 3, price: 1080, unit: "حبة", specs: [], auto: false };
    const items = [{ key: "INV_DEYE_8K_1P", name: "إنفرتر 8 كيلو", price: 1080, unit: "حبة", specs: [], category: "inverters", kind: "item", active: true, auto_rules: [] },
      ...["installation", "accessories"].map((mode) => ({ key: mode, name: mode, price: 100, unit: "حبة", specs: [], category: "extras", kind: "item", active: true, auto_rules: [{ scope: "all", qty_mode: mode }] }))];
    const q = applyAutoRules([inv], items, (i) => i.key, "com");
    expect(q.find((i) => i.key === "installation")?.qty).toBe(2.25);
    expect(q.find((i) => i.key === "accessories")?.qty).toBe(2.75);
  });
});