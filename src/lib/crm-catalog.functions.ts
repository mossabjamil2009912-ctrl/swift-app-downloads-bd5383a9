import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { crmCatalogSchema } from "./crm-catalog";

export const getCrmCatalog = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const secret = process.env['CRM_BOT_SECRET'];
  if (!secret) throw new Error("لم يتم إعداد الاتصال بنظام ACTES CRM.");
  try {
    const response = await fetch("https://conversation-compass-customer-trails.lovable.app/api/public/bot-catalog", {
      headers: { "x-bot-secret": secret, Accept: "application/json" },
      cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error("catalog unavailable");
    return JSON.stringify(crmCatalogSchema.parse(await response.json()));
  } catch {
    throw new Error("تعذر تحديث أصناف وأسعار ACTES CRM؛ أعد المحاولة قبل إصدار العرض.");
  }
});