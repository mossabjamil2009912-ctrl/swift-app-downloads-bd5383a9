import type { CrmFormulas } from "./crm-catalog";
export interface CatalogItem { key: string; name: string; unit: string; price: number; category: string; specs: string[]; active: boolean; kind: string; auto_rules: Record<string, unknown>[] }
export interface CrmLine { key: string; name: string; unit: string; price: number; qty: number; specs: string[]; auto: boolean }
export interface InverterOption { key: string; name: string; kw: number; hv: boolean; three: boolean; price: number; units: number; cost: number }
export interface PvDistribution { per: number; strings: number; lengths: number[]; connections: { inverter: number; mppt: number; panels: number }[]; valid: boolean; reason: string }
export interface VoltageRange { min: number; max: number }
export interface MedicalInput { counts: Record<string, number>; hours: Record<string, number>; extraKw: number; outageHours: number; goal: "full" | "partial" | "backup" }
export interface MedicalResult { peakKw: number; inverterKw: number; dailyKwh: number; solarKwh: number; backupKwh: number; nightPct: number }
export function medicalLoad(input: MedicalInput, formulas: CrmFormulas["medical"]): MedicalResult;
export function commercialOptions(items: CatalogItem[], daily: number, peak: number, three: boolean, f: CrmFormulas, hv: boolean): InverterOption[];
export function panelSelection(daily: number, inverter: InverterOption, f: CrmFormulas): { panels: number; strings: number };
export function pvDistribution(panels: number, phase: boolean | "hv", count: number, f: CrmFormulas, inverterKey: string, watts: number, equal?: boolean): PvDistribution;
export function acProtection(items: CatalogItem[], inverters: { key: string; qty: number }[], three: boolean, f: CrmFormulas): { item?: CatalogItem; missing: boolean; reqMainA: number };
export function gridProtection(items: CatalogItem[], inverters: { key: string; qty: number }[], f: CrmFormulas): { item?: CatalogItem; missing: boolean; reqMainA: number };
export function hvBatteryCount(count: number, f: CrmFormulas, range: VoltageRange | null): { bat: number; bcu: number; ebc: number; bdc: number };
export function batteryVoltageRange(key: string, specs: string[]): VoltageRange | null;
export function batteryRange(range: VoltageRange | null, nom: number, max: number, minimum: number, maximum: number): VoltageRange;
export function rackDistribution(count: number, minimum: number, maximum: number): { bat: number; racks: number; perMin: number; perMax: number };
export const batteryVoltages: Record<string, { nom: number; max: number }>;
export function acCableKey(kw: number, three: boolean, f: CrmFormulas): string | null;
export function applyAutoRules(lines: CrmLine[], items: CatalogItem[], resolve: (item: CrmLine) => string, type: "res" | "com", excluded?: Set<string>): CrmLine[];
export function alternativeBatteryBom(choice: string, need: number, f: CrmFormulas, range: VoltageRange | null): [string, number][] | null;