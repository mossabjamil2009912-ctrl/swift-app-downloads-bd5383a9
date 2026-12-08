import { describe, expect, it } from "vitest";
import { systemSldParams, type SystemInput } from "@/lib/sld-system-input";
import { buildSld } from "@/lib/sld-engine";

const input: SystemInput = { project: "مصنع الاختبار", panel: "Suntech 720W", wp: 720, voc: 48.45, vmp: 40.45, isc: 18.83, panels: 16, inverter: "Deye SUN-12K-SG04LP1-EU", kw: 12, inverters: 1, phase3: false, vmin: 150, vmax: 500, mppt: 2, mode: "hyb", battery: "", batteryKwh: 0, batteries: 0, batteryV: 0 };

describe("Standalone SLD system data", () => {
  it("creates protection boards without loads, diesel or cost", () => {
    const model = buildSld(systemSldParams(input));
    expect(model?.dcBox?.ways).toBe(2);
    expect(model?.dcBox?.fuseA).toBe(32);
    expect(model?.acBox?.breakerA).toBe(80);
    expect(model?.pv?.qty).toBe(16);
    expect(model?.battery).toBeNull();
  });
  it("preserves phase selection instead of inferring it from power", () => {
    expect(buildSld(systemSldParams({ ...input, phase3: true }))?.acBox?.breakerA).toBe(25);
  });
  it("does not discard panels to make equal strings", () => {
    expect(() => systemSldParams({ ...input, panels: 17 })).toThrow();
  });
  it("adds battery protection only with complete storage data", () => {
    const model = buildSld(systemSldParams({ ...input, battery: "Pylontech", batteryKwh: 5.12, batteries: 2, batteryV: 51.2 }));
    expect(model?.battery?.totalKwh).toBe(10.24);
    expect(model?.batBox?.rating).toBe("DC breaker 315 A — preliminary");
    expect(() => systemSldParams({ ...input, battery: "Pylontech" })).toThrow();
  });
  it("sizes battery protection from catalog current rather than full AC power", () => {
    const model = buildSld(systemSldParams({ ...input, battery: "Pylontech", batteryKwh: 5.12, batteries: 2, batteryV: 51.2, batteryMaxA: 240 }));
    expect(model?.battery?.current).toBe(240);
    expect(model?.battery?.breakerA).toBe(315);
  });
  it("uses catalog current across all inverters without false high-current rejection", () => {
    const model = buildSld(systemSldParams({ ...input, panels: 48, inverters: 3, battery: "Pylontech", batteryKwh: 5.12, batteries: 6, batteryV: 51.2, batteryMaxA: 200 }));
    expect(model?.battery?.current).toBe(600);
    expect(model?.battery?.breakerA).toBe(800);
    expect(model?.pv?.qty).toBe(48);
  });
  it("rejects low bank voltage for a known high-voltage inverter even with a current limit", () => {
    expect(() => systemSldParams({ ...input, inverter: "Deye SUN-50K-SG01HP3-EU-BM3", kw: 50, phase3: true, battery: "Pylontech", batteryKwh: 5.12, batteries: 2, batteryV: 51.2, batteryMaxA: 100 })).toThrow("160–800V");
  });
  it("creates a diagram for a compatible high-voltage bank", () => {
    const model = buildSld(systemSldParams({ ...input, inverter: "Deye SUN-50K-SG01HP3-EU-BM3", kw: 50, phase3: true, panels: 32, vmax: 1000, mppt: 3, battery: "HV bank", batteryKwh: 30, batteries: 1, batteryV: 400, batteryMaxA: 100 }));
    expect(model?.battery?.breakerA).toBe(125);
    expect(model?.acBox?.breakerA).toBe(100);
  });
  it("never proposes an 800A breaker for a higher required battery current", () => {
    expect(() => systemSldParams({ ...input, panels: 48, inverters: 3, battery: "Pylontech", batteryKwh: 5.12, batteries: 6, batteryV: 51.2, batteryMaxA: 240 })).toThrow("900A");
  });
  it("rejects invalid catalog current", () => {
    for (const batteryMaxA of [0, -1, NaN, Infinity]) expect(() => systemSldParams({ ...input, battery: "Pylontech", batteryKwh: 5.12, batteries: 2, batteryV: 51.2, batteryMaxA })).toThrow();
  });
});