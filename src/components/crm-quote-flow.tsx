import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Download, Home, RefreshCw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import logo from "@/assets/actes-wordmark.png.asset.json";
import { VOLTAGE_ORDER, type CrmCatalog } from "@/lib/crm-catalog";
import { buildCrmQuote, catalogItems, DEVICE_NAMES, quoteLoads, quoteOptions, type QuoteInput, type QuoteSector } from "@/lib/crm-quote";
import { createCrmQuotePdf, downloadCrmQuote } from "@/lib/crm-quote-pdf";

const SECTORS = { residential: "المنظومة السكنية", commercial: "المنظومة التجارية", medical: "المنظومة الصحية" };
const STEPS = ["بيانات الفريق", "نوع المنظومة", "الاستهلاك والأحمال", "توزيع الاستهلاك والجهد", "معدات المنظومة", "البنود الإضافية", "عرض السعر"];
const INITIAL: QuoteInput = { sector: "residential", method: "daily", consumption: 0, peak: 0, nightPct: 50, voltage: "HV", three: true, battery: "BAT_UF5000", inverter: "", panel: "PV_SUNTECH_720", medical: { counts: {}, hours: {}, extraKw: 0, outageHours: 8, goal: "full" }, extras: {} };
const nf = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
type Props = { catalog: CrmCatalog; refresh: () => Promise<CrmCatalog>; refreshing: boolean; syncError: boolean };

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-2 text-sm font-semibold"><span>{label}</span>{children}</label>;
}
function NumberField({ label, value, onChange, max, integer }: { label: string; value: number; onChange: (n: number) => void; max?: number; integer?: boolean }) {
  return <Field label={label}><Input aria-label={label} type="number" inputMode={integer ? "numeric" : "decimal"} min={0} max={max} step={integer ? 1 : "any"} value={value || ""} onChange={(e) => onChange(Number(e.target.value))} /></Field>;
}

export function CrmQuoteFlow({ catalog, refresh, refreshing, syncError }: Props) {
  const [step, setStep] = useState(0);
  const [team, setTeam] = useState({ name: "", phone: "" });
  const [input, setInput] = useState<QuoteInput>(INITIAL);
  const [error, setError] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdf, setPdf] = useState<File | null>(null);
  const documentRef = useRef<HTMLDivElement>(null);
  const currentCatalog = useRef(catalog);
  currentCatalog.current = catalog;
  useEffect(() => {
    try {
      const raw = localStorage.getItem("actes.quote-team");
      if (raw) {
        const saved = JSON.parse(raw) as { name?: unknown; phone?: unknown };
        if (typeof saved.name === "string" && saved.name.trim() && typeof saved.phone === "string" && /^[+\d\s()-]{7,20}$/.test(saved.phone)) {
          setTeam({ name: saved.name, phone: saved.phone }); setStep(1);
        }
      }
    } catch { /* Embedded browsers can block storage; the current session still works. */ }
    setInput((old) => ({ ...old, medical: { ...old.medical, outageHours: catalog.FORMULAS.medical.outageHours } }));
  }, []);
  useEffect(() => { setPdf(null); }, [catalog, input, team]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [step]);
  const patch = (values: Partial<QuoteInput>) => { setInput((old) => ({ ...old, ...values })); setError(""); };
  const items = useMemo(() => catalogItems(catalog), [catalog]);
  const equipment = useMemo(() => {
    try { return { options: quoteOptions(catalog, input), error: "" }; }
    catch (e) { return { options: [], error: e instanceof Error ? e.message : "تعذر الحساب" }; }
  }, [catalog, input]);
  const result = useMemo(() => {
    if (step < 4 || !input.inverter) return null;
    try { return { quote: buildCrmQuote(catalog, input), error: "" }; }
    catch (e) { return { quote: null, error: e instanceof Error ? e.message : "تعذر الحساب" }; }
  }, [catalog, input, step]);
  const quote = result?.quote;
  const selectedInv = equipment.options.find((i) => i.key === input.inverter);
  const isHV = input.sector !== "residential" && input.voltage === "HV";
  const batteries = items.filter((i) => i.category === "batteries" && !/HV|هاي فولتج/.test(i.name) && /5\.12|16/.test(i.name));
  const load = (() => { try { return quoteLoads(catalog, input); } catch { return null; } })();

  async function next() {
    setError("");
    if (step === 0) {
      if (!team.name.trim() || !/^[+\d\s()-]{7,20}$/.test(team.phone)) return setError("أدخل الاسم ورقم هاتف صحيحاً.");
      try { localStorage.setItem("actes.quote-team", JSON.stringify(team)); } catch { /* memory only */ }
    }
    if (step === 2) {
      if (input.sector === "medical") {
        if (!Object.values(input.medical.counts).some((v) => v > 0) && !(input.medical.extraKw > 0)) return setError("أضف جهازاً أو حملاً إضافياً.");
        if (Object.values(input.medical.counts).some((v) => v < 0 || !Number.isInteger(v)) || Object.values(input.medical.hours).some((v) => v < 0 || v > 24)) return setError("راجع عدد الأجهزة وساعات التشغيل من 0 إلى 24.");
      } else if (!(input.consumption > 0) || (input.sector === "commercial" && !(input.peak > 0))) return setError("أدخل استهلاكاً وحملاً صحيحين أكبر من صفر.");
    }
    if (step === 3) {
      patch({ inverter: "", battery: isHV ? "h112s" : "BAT_UF5000" });
    }
    if (step === 4 && (!selectedInv || equipment.error)) return setError(equipment.error || "اختر الإنفرتر المناسب.");
    if (step === 4 && result?.error) return setError(result.error);
    if (step === 5) {
      try { const fresh = await refresh(); buildCrmQuote(fresh, input); }
      catch (e) { return setError(e instanceof Error ? e.message : "تعذر تحديث الأسعار."); }
    }
    setStep((s) => Math.min(6, s + 1));
  }
  async function preparePdf() {
    setError(""); setPdfBusy(true);
    try {
      const fresh = await refresh();
      buildCrmQuote(fresh, input);
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (!documentRef.current) throw new Error("تعذر تجهيز العرض.");
      const before = currentCatalog.current;
      const file = await createCrmQuotePdf(documentRef.current);
      if (before !== currentCatalog.current) throw new Error("تحدثت الأسعار أثناء تجهيز الملف؛ أعد تحميله.");
      setPdf(file); downloadCrmQuote(file);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تجهيز PDF."); }
    finally { setPdfBusy(false); }
  }
  async function sharePdf() {
    if (!pdf) return;
    try {
      if (navigator.canShare?.({ files: [pdf] })) await navigator.share({ files: [pdf], title: "عرض سعر أكتس" });
      else downloadCrmQuote(pdf);
    } catch (e) { if (!(e instanceof Error && e.name === "AbortError")) setError("تعذرت المشاركة؛ يمكنك تحميل الملف وإرساله."); }
  }

  return <div dir="rtl" className="min-h-dvh bg-background text-foreground">
    <header className="border-b-2 border-brand bg-card"><div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
      <img src={logo.url} alt="ACTES" className="h-8 w-auto" /><h1 className="text-base font-bold sm:text-lg">حاسبة عروض الأسعار</h1>
      <Button variant="ghost" size="icon" asChild title="الرئيسية"><Link to="/"><Home /></Link></Button>
    </div></header>
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-2 border-b border-border pb-3 text-xs text-muted-foreground">
        <span>ACTES CRM · {syncError ? "تعذر تحديث الأسعار" : "أسعار مباشرة"}</span>
        <Button variant="ghost" size="sm" disabled={refreshing} onClick={() => { void refresh().catch(() => setError("تعذر تحديث الأسعار.")); }} title="تحديث الأسعار"><RefreshCw className={refreshing ? "animate-spin" : ""} />تحديث</Button>
      </div>
      <div className="mb-7 grid gap-3"><p className="text-xs font-bold text-primary">الخطوة {step + 1} من 7</p><h2 className="text-2xl font-bold">{STEPS[step]}</h2><div className="flex gap-1.5" aria-hidden>{STEPS.map((_, i) => <span key={i} className={`h-1 flex-1 ${i <= step ? "bg-primary" : "bg-muted"}`} />)}</div></div>
      <div key={step} className="grid gap-5">
        {step === 0 && <div className="grid max-w-xl gap-5">
          <Field label="الاسم"><Input aria-label="الاسم" autoComplete="name" value={team.name} onChange={(e) => setTeam({ ...team, name: e.target.value })} /></Field>
          <Field label="رقم الهاتف"><Input aria-label="رقم الهاتف" type="tel" autoComplete="tel" dir="ltr" value={team.phone} onChange={(e) => setTeam({ ...team, phone: e.target.value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)) })} /></Field>
        </div>}
        {step === 1 && <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(SECTORS) as QuoteSector[]).map((sector) => <Button key={sector} variant={input.sector === sector ? "default" : "outline"} className="h-20 whitespace-normal text-base" onClick={() => { patch({ sector, method: "daily", inverter: "", extras: {} }); setStep(2); }}>{SECTORS[sector]}</Button>)}
          <Button variant="outline" className="h-20 whitespace-normal text-base text-muted-foreground" onClick={() => setError("قريباً تحت الإعداد")}>المنظومة الزراعية والصناعية</Button>
          <Button variant="link" className="justify-start" onClick={() => setStep(0)}>تعديل بيانات الفريق</Button>
        </div>}
        {step === 2 && input.sector !== "medical" && <div className="grid max-w-2xl gap-5">
          {input.sector === "residential" && <div className="grid grid-cols-2 gap-2">{(["daily", "bill"] as const).map((method) => <Button key={method} variant={input.method === method ? "default" : "outline"} onClick={() => patch({ method })}>{method === "bill" ? "الفاتورة الشهرية" : "الاستهلاك اليومي"}</Button>)}</div>}
          <NumberField label={input.method === "bill" ? "قيمة الفاتورة الشهرية (ريال)" : input.sector === "residential" ? "الاستهلاك اليومي (kWh/يوم)" : "استهلاك النهار (kWh/يوم)"} value={input.consumption} onChange={(consumption) => patch({ consumption })} />
          {input.method === "bill" && <p className="text-sm text-muted-foreground">سعر الكيلووات: {nf(catalog.KWH_PRICE)} ريال · {catalog.FORMULAS.days} يوماً</p>}
          {input.sector === "commercial" && <NumberField label="الحمل الأقصى Peak Load (kW)" value={input.peak} onChange={(peak) => patch({ peak })} />}
          {load && <p className="font-bold text-primary">الاستهلاك اليومي: {nf(load.daily)} kWh</p>}
        </div>}
        {step === 2 && input.sector === "medical" && <div className="grid gap-5">
          {Object.entries(catalog.FORMULAS.medical.devices).map(([key, device]) => <div key={key} className="grid gap-3 border-b border-border pb-4 sm:grid-cols-[2fr_1fr_1fr]">
            <div><h3 className="font-bold">{DEVICE_NAMES[key] ?? key}</h3><p className="text-xs text-muted-foreground">ذروة {device.peak} kW · متوسط {device.avg} kW · استعداد {device.standby} kW</p></div>
            <NumberField label={`عدد ${DEVICE_NAMES[key] ?? key}`} integer value={input.medical.counts[key] ?? 0} onChange={(v) => patch({ medical: { ...input.medical, counts: { ...input.medical.counts, [key]: v } } })} />
            <NumberField label={`ساعات ${DEVICE_NAMES[key] ?? key}`} max={24} value={input.medical.hours[key] ?? device.hours} onChange={(v) => patch({ medical: { ...input.medical, hours: { ...input.medical.hours, [key]: v } } })} />
          </div>)}
          <div className="grid gap-4 sm:grid-cols-2"><NumberField label="حمل إضافي (kW)" value={input.medical.extraKw} onChange={(v) => patch({ medical: { ...input.medical, extraKw: v } })} /><NumberField label="ساعات انقطاع الكهرباء" max={24} value={input.medical.outageHours} onChange={(v) => patch({ medical: { ...input.medical, outageHours: v } })} /></div>
          <Field label="هدف المنظومة"><Select value={input.medical.goal} onValueChange={(goal: "full" | "partial" | "backup") => patch({ medical: { ...input.medical, goal } })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="full">تغطية كاملة</SelectItem><SelectItem value="partial">تغطية جزئية</SelectItem><SelectItem value="backup">طاقة احتياطية</SelectItem></SelectContent></Select></Field>
          {load?.medical && <p className="font-bold text-primary">حمل العاكس: {nf(load.medical.inverterKw)} kW · طاقة يومية: {nf(load.daily)} kWh · احتياطي: {nf(load.medical.backupKwh)} kWh</p>}
        </div>}
        {step === 3 && <div className="grid max-w-2xl gap-6">
          {input.sector !== "medical" && <><div className="flex justify-between font-bold"><span>نهار {100 - input.nightPct}%</span><span>ليل {input.nightPct}%</span></div><Slider aria-label="نسبة الاستهلاك الليلي" min={0} max={100} step={1} value={[input.nightPct]} onValueChange={(values) => patch({ nightPct: values[0] ?? 50 })} /><div className="flex gap-2">{Object.entries(catalog.FORMULAS.night).map(([key, value]) => <Button key={key} variant={input.nightPct === value ? "default" : "outline"} onClick={() => patch({ nightPct: value })}>ليل {value}%</Button>)}</div></>}
          {input.sector !== "residential" && <><h3 className="font-bold">جهد المنظومة</h3><div className="grid grid-cols-2 gap-2">{VOLTAGE_ORDER.map((voltage) => <Button key={voltage} variant={input.voltage === voltage ? "default" : "outline"} onClick={() => patch({ voltage })}>{voltage === "HV" ? "جهد عالي HV" : "جهد منخفض LV"}</Button>)}</div>{input.voltage === "LV" && <div className="grid grid-cols-2 gap-2"><Button variant={!input.three ? "default" : "outline"} onClick={() => patch({ three: false })}>سنجل فاز</Button><Button variant={input.three ? "default" : "outline"} onClick={() => patch({ three: true })}>ثري فاز</Button></div>}</>}
        </div>}
        {step === 4 && <div className="grid gap-5">
          <Field label="الألواح"><Select value={input.panel} onValueChange={(panel) => patch({ panel, inverter: "" })}><SelectTrigger className="h-auto min-h-11 text-start [&>span]:whitespace-normal"><SelectValue /></SelectTrigger><SelectContent>{items.filter((i) => i.category === "panels").map((item) => <SelectItem key={item.key} value={item.key}>{item.name}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="البطاريات"><Select value={input.battery} onValueChange={(battery) => patch({ battery })}><SelectTrigger className="h-auto min-h-11 text-start [&>span]:whitespace-normal"><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="none">بدون بطاريات</SelectItem>
            {isHV ? <>{[["h112s", "Hithium 16 HV"], ["m1", "Pylontech M1"], ["m5", "Pylontech M5"], ["m1d", "Pylontech M1D"], ["reef", "Pylontech ReefMagic"], ["cab112", "Hithium 112C"], ["cab261", "Pylontech 261"], ["cab313", "Pylontech 313"]].map(([key, title]) => key && title ? <SelectItem key={key} value={key}>{title}</SelectItem> : null)}</> : batteries.map((item) => <SelectItem key={item.key} value={item.key}>{item.name}</SelectItem>)}
          </SelectContent></Select></Field>
          <h3 className="font-bold">الإنفرتر وعدد الألواح</h3>
          <div className="grid gap-3 sm:grid-cols-2">{equipment.options.map((inv) => <Button key={inv.key} variant={input.inverter === inv.key ? "default" : "outline"} className="h-auto min-h-24 flex-col items-start whitespace-normal p-4 text-start" onClick={() => patch({ inverter: inv.key })}><span className="font-bold">{inv.name}</span><span>{inv.units} × {inv.kw} kW · {nf(inv.cost)} $</span></Button>)}</div>
          {!equipment.options.length && <p role="alert" className="text-destructive">{equipment.error || "لا يوجد إنفرتر متوافق؛ عدّل الاستهلاك أو الجهد."}</p>}
          {selectedInv && <p className="text-sm font-bold text-primary">قدرة العواكس الإجمالية: {selectedInv.kw * selectedInv.units} kW</p>}
          {quote && <p className="text-sm font-bold text-primary">عدد الألواح: {quote.panels} · عدد الاسترنقات: {quote.distribution.strings}</p>}
        </div>}
        {step === 5 && <div className="grid gap-4">
          {quote && <p className="font-bold">{quote.panels} لوح · {quote.distribution.strings} استرنق · {quote.inverter.units} إنفرتر</p>}
          {[['grounding', 'التأريض'], ['lightning', 'مانعة الصواعق'], ['panel_mounts', 'قواعد التثبيت']].map(([category, title]) => <section key={category} className="border-b border-border pb-4"><h3 className="mb-3 font-bold">{title}</h3><div className="grid gap-3">{items.filter((i) => i.category === category).map((item) => <div key={item.key} className="flex items-center gap-3"><Checkbox aria-label={item.name} checked={(input.extras[item.key] ?? 0) > 0} onCheckedChange={(on) => patch({ extras: { ...input.extras, [item.key]: on ? 1 : 0 } })} /><span className="min-w-0 flex-1 text-sm">{item.name} · {nf(item.price)} $/{item.unit}</span>{(input.extras[item.key] ?? 0) > 0 && <Input type="number" min={0} step="any" aria-label={`كمية ${item.name}`} className="w-20" value={input.extras[item.key]} onChange={(e) => patch({ extras: { ...input.extras, [item.key]: Math.max(0, Number(e.target.value)) } })} />}</div>)}</div></section>)}
          {isHV && <label className="flex items-center gap-3 font-bold"><Checkbox checked={!!input.extras['grid']} onCheckedChange={(on) => patch({ extras: { ...input.extras, grid: on ? 1 : 0 } })} />لوحة AC Protection Grid — اختيارية</label>}
        </div>}
        {step === 6 && quote && <>
          <div ref={documentRef} className="overflow-hidden bg-card p-3 text-foreground sm:p-6" data-testid="crm-quote-document">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b-2 border-brand pb-4"><img src={logo.url} alt="ACTES" className="h-8 w-auto" /><div><h3 className="text-lg font-bold">عرض سعر — {SECTORS[input.sector]}</h3><p className="text-sm">{team.name} · {team.phone}</p></div></div>
            <div className="mb-4 grid grid-cols-2 gap-3 text-sm"><span>استهلاك يومي: {nf(quote.load.daily)} kWh</span><span>قدرة العواكس: {quote.inverter.kw * quote.inverter.units} kW</span><span>{quote.panels} لوح · {quote.distribution.strings} استرنق</span><span>العملة: الدولار الأمريكي</span></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-start text-sm"><thead className="bg-secondary text-secondary-foreground"><tr>{["الصنف", "الكمية", "الوحدة", "السعر $", "الإجمالي $"].map((title) => <th key={title} className="p-2 text-start">{title}</th>)}</tr></thead><tbody>{quote.items.map((item) => <tr key={item.key} className="border-b border-border"><td className="max-w-72 p-2"><strong>{item.name}</strong>{item.auto && <span className="block text-xs text-muted-foreground">إضافة معتمدة من CRM</span>}</td><td className="p-2">{nf(item.qty)}</td><td className="p-2">{item.unit}</td><td className="p-2">{nf(item.price)}</td><td className="p-2">{nf(item.total)}</td></tr>)}</tbody></table></div>
            <div className="mt-5 flex justify-between border-t-2 border-brand pt-4 text-lg font-bold"><span>الإجمالي</span><span>{nf(quote.total)} $</span></div>
            <p className="mt-4 text-xs text-muted-foreground">تحديث CRM: {new Date(quote.updatedAt).toLocaleString("ar")}</p>
            {quote.items.some((item) => item.price === 0) && <p className="mt-2 text-xs font-semibold text-muted-foreground">توجد بنود بسعر 0 حسب الأسعار المسجلة في ACTES CRM.</p>}
          </div>
          <div className="flex flex-wrap gap-3"><Button disabled={pdfBusy || syncError || refreshing} onClick={() => void preparePdf()}><Download />{pdfBusy ? "جارٍ تجهيز PDF" : "تحميل عرض السعر PDF"}</Button><Button variant="outline" disabled={!pdf || syncError || pdfBusy} onClick={() => void sharePdf()}><Share2 />مشاركة PDF</Button></div>
          <section className="border-t border-border pt-5"><h3 className="mb-3 font-bold">المواصفات الفنية</h3><div className="flex flex-wrap gap-3">{Object.entries(catalog.CATALOG_FILES).filter(([key]) => {
            const aliases: Record<string, string> = { BAT_UF5000: "bat_pylon_5", BAT_FIDUS_PRO_5_12K: "bat_fidus_pro_5", BAT_FIDUS_16K: "bat_fidus_16", BAT_HITHIUM_16K_LV: "bat_hithium_16", BAT_HITHIUM_16K_HV: "bat_legend_112s", BAT_PYLON_M1D_18K: "bat_pylon_m1d", BAT_PYLON_REEFMAGIC_7_5K: "bat_pylon_reef", BAT_PYLON_M1_4_74K: "bat_pylon_m1c", BAT_PYLON_M5_15_68K: "bat_pylon_m5a" };
            return quote.items.some((item) => {
              if (aliases[item.key] === key) return true;
              const pv = item.key.match(/^PV_SUNTECH_(\d+)/);
              if (pv) return key === `panel_${pv[1]}`;
              const inv = item.key.match(/^INV_(DEYE|SOLIS)_(\d+)K/);
              if (inv) return key === `inv_${inv[1]?.toLowerCase()}_${inv[2]}` || (inv[1] === "SOLIS" && key === (Number(inv[2]) <= 50 ? "inv_solis_30_50" : "inv_solis_75_125"));
              return false;
            });
          }).map(([key, file]) => <Button key={key} variant="link" className="h-auto whitespace-normal p-0 text-start" asChild><a href={file.link} target="_blank" rel="noopener noreferrer">{file.caption.replace(/📄/g, "")}</a></Button>)}</div></section>
        </>}
        {(error || result?.error || syncError) && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm font-semibold text-destructive">{error || result?.error || "تعذر تحديث الأسعار؛ أعد المحاولة قبل إصدار العرض."}</p>}
      </div>
      <footer className="mt-7 flex flex-wrap justify-between gap-3 border-t border-border pt-5">
        {step > 0 ? <Button variant="outline" onClick={() => { setStep((s) => s - 1); setError(""); }}><ArrowRight />رجوع</Button> : <span />}
        {step !== 1 && step < 6 && <Button disabled={refreshing || (step === 5 && !quote)} onClick={() => void next()}>متابعة</Button>}
        {step === 6 && <Button variant="outline" onClick={() => { setStep(1); setInput(INITIAL); setError(""); }}>عرض جديد</Button>}
      </footer>
    </main>
  </div>;
}