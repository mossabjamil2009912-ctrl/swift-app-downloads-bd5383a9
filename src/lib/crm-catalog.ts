import { z } from "zod";

const positive = z.number().positive();
export const crmFormulasSchema = z.object({
  days: positive, sun: positive, dod: positive, panelW: positive, pvSafety: positive,
  maxInverters: positive.max(20), lvMaxKw: positive, batKwh: positive,
  dcMaxLines: positive, dcStep: positive, dcCablePerString: positive, acCablePerInv: positive,
  acSingleV: positive, acThreeDiv: positive, acSafety: positive, cableM: positive, mc4PerString: positive,
  panelVoc: positive, panelVmp: positive, panelImp: positive, panelIsc: positive, coldFactor: positive,
  vmaxSingle: positive, vmaxThree: positive, vmaxHV: positive, vmpHotFactor: positive, vmpColdFactor: positive,
  hvMinBat: positive, hvBatPerBcu: positive, ebcOver: positive,
  m1Kwh: positive, m1MinBat: positive, m1MaxBat: positive, m1RackSmall: positive,
  m5Kwh: positive, m5MinBat: positive, m5MaxBat: positive, m5RackSmall: positive, m5RackMedium: positive,
  m1dKwh: positive, m1dMinBat: positive, m1dMaxBat: positive,
  reefKwh: positive, reefMinBat: positive, reefMaxBat: positive,
  night: z.record(z.string(), z.number().min(0).max(100)),
  pvMax: z.record(z.string(), positive),
  pvLimits: z.record(z.string(), z.object({ min: positive, max: positive, vdc: positive, inputs: z.array(z.number().nonnegative()), amps: z.array(z.number().nonnegative()), isc: z.array(z.number().nonnegative()) })),
  acTable1P: z.array(z.tuple([positive, positive])), acTable3P: z.array(z.tuple([positive, positive])),
  mode: z.enum(["eq", "ranges"]),
  medical: z.object({ devices: z.record(z.string(), z.object({ peak: z.number().nonnegative(), avg: z.number().nonnegative(), standby: z.number().nonnegative(), hours: z.number().min(0).max(24) })), safety: positive, partialShare: z.number().min(0).max(1), outageHours: z.number().min(0).max(24) }),
}).passthrough();
export type CrmFormulas = z.infer<typeof crmFormulasSchema>;

export const crmCatalogSchema = z.object({
  ITEMS: z.record(z.string(), z.object({ name: z.string(), unit: z.string(), price: z.coerce.number().nonnegative(), category: z.string(), specs: z.unknown().optional() })),
  ITEM_PRICES: z.record(z.string(), z.coerce.number().nonnegative()),
  FORMULAS: crmFormulasSchema,
  KWH_PRICE: z.coerce.number().positive(),
  AUTO_RULES: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
  CATALOG_FILES: z.record(z.string(), z.object({ filename: z.string(), caption: z.string(), link: z.string().url() })),
  updated_at: z.string(),
});
export type CrmCatalog = z.infer<typeof crmCatalogSchema>;

export const CRM_REFRESH_MS = 60_000;
export const QUOTE_SECTORS = ["residential", "commercial", "medical", "coming"] as const;
export const VOLTAGE_ORDER = ["HV", "LV"] as const;
export const RESIDENTIAL_BATTERIES = [5.12, 16] as const;