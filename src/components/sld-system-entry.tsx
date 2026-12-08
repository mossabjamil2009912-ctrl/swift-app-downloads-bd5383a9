import { useEffect, useState } from "react";
import { Network, Pencil, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import SldDiagram from "@/components/sld-diagram";
import { SLD_PANELS, SLD_INVERTERS, systemSldParams } from "@/lib/sld-system-input";
import type { SldParams } from "@/lib/sld-engine";

export function SldSystemEntry() {
  const [named, setNamed] = useState(false);
  const [project, setProject] = useState("");
  const [f, setF] = useState({ panel: "", wp: "", panels: "", voc: "", vmp: "", isc: "", inverter: "", kw: "", inverters: "", vmin: "", vmax: "", mppt: "", battery: "", batteryKwh: "", batteries: "", batteryV: "", batteryMaxA: "" });
  const [phase3, setPhase3] = useState(false);
  const [mode, setMode] = useState("hyb");
  const [cab, setCab] = useState(false);
  const [params, setParams] = useState<SldParams | null>(null);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(false);
  useEffect(() => { window.scrollTo({ top: 0 }); document.querySelectorAll<HTMLElement>("main").forEach((main) => { main.scrollTop = 0; }); }, [named, params]);
  const field = (key: keyof typeof f, title: string, numeric = true) => (
    <label className="grid min-w-0 gap-1 text-xs font-bold">
      {title}
      <input aria-label={title} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} inputMode={numeric ? "decimal" : "text"} className="min-w-0 w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm font-normal" />
    </label>
  );
  const submit = () => {
    try {
      const next = systemSldParams({ project, panel: f.panel, wp: Number(f.wp), panels: Number(f.panels), voc: Number(f.voc), vmp: Number(f.vmp), isc: Number(f.isc), inverter: f.inverter, kw: Number(f.kw), inverters: Number(f.inverters), vmin: Number(f.vmin), vmax: Number(f.vmax), mppt: Number(f.mppt), phase3, mode, battery: f.battery, batteryKwh: Number(f.batteryKwh), batteries: Number(f.batteries), batteryV: Number(f.batteryV), ...(f.batteryMaxA.trim() ? { batteryMaxA: Number(f.batteryMaxA) } : {}) });
      setParams(next); setError(""); window.scrollTo({ top: 0 });
    } catch (e) { setError(e instanceof Error ? e.message : "راجع بيانات المنظومة."); }
  };
  if (params) return <div className="space-y-4">
    <p className="rounded-md border border-border bg-muted p-3 text-xs leading-6"><ShieldCheck className="me-1 inline size-4" />مخطط أولي — لوحات الحماية ومقاساتها مقترحة؛ يلزم اعتماد مهندس بعد فحص درجات الحرارة وتيارات المعدات والتأريض والكابلات والحماية المدمجة.</p>
    <Button variant="outline" onClick={() => setParams(null)}><Pencil /> تعديل البيانات</Button>
    <SldDiagram params={params} />
  </div>;
  if (!named) return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (project.trim()) setNamed(true); }}>
    <h3 className="text-sm font-black">بيانات الجهة صاحبة المشروع</h3>
    <label className="grid gap-1 text-xs font-bold">اسم المشروع / الشركة / المصنع<input aria-label="اسم المشروع / الشركة / المصنع" value={project} onChange={(e) => setProject(e.target.value)} maxLength={80} required className="rounded-md border border-border bg-background px-3 py-2.5 text-sm" /></label>
    <Button type="submit" disabled={!project.trim()}>متابعة</Button>
  </form>;
  return <form className="space-y-5 pb-20 lg:pb-0" onSubmit={(e) => { e.preventDefault(); submit(); }}>
    <h3 className="text-sm font-black">بيانات المنظومة — {project}</h3>
    <div className="flex flex-wrap gap-2">{[["hyb", "هجين"], ["grid", "متصل بالشبكة"], ["off", "مستقل"]].map(([id, title]) => <Button key={id} type="button" size="sm" variant={mode === id ? "default" : "outline"} onClick={() => setMode(id ?? "hyb")}>{title}</Button>)}</div>
    <div className="space-y-3">
      <h4 className="text-xs font-black">الألواح</h4>
      <div className="flex flex-wrap gap-2">{SLD_PANELS.map((p) => <Button key={p.model} type="button" size="sm" variant={f.panel === p.model ? "default" : "outline"} onClick={() => setF({ ...f, panel: p.model, wp: String(p.wp), voc: String(p.voc), vmp: String(p.vmp), isc: String(p.isc) })}>{p.model}</Button>)}<Button type="button" variant="outline" size="sm" onClick={() => { setF({ ...f, panel: "", wp: "", voc: "", vmp: "", isc: "" }); setDetails(true); }}>أخرى</Button></div>
      <div className="grid gap-3 sm:grid-cols-3">{field("panel", "اسم اللوح / الموديل", false)}{field("wp", "قدرة اللوح (W)")}{field("panels", "عدد الألواح")}</div>
    </div>
    <div className="space-y-3">
      <h4 className="text-xs font-black">الانفرترات</h4>
      <select aria-label="اختيار موديل الانفرتر" value={SLD_INVERTERS.some((i) => i.model === f.inverter) ? f.inverter : ""} className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-xs" onChange={(e) => { const inv = SLD_INVERTERS.find((i) => i.model === e.target.value); if (!inv) { setF({ ...f, inverter: "", kw: "", vmin: "", vmax: "", mppt: "" }); setDetails(true); return; } setF({ ...f, inverter: inv.model, kw: String(inv.kwac), vmin: String(inv.vmin), vmax: String(inv.vmax), mppt: String(inv.mppt) }); setPhase3(inv.phase3); }}>
        <option value="">أخرى / اختيار الموديل</option>{SLD_INVERTERS.map((i) => <option key={i.model} value={i.model}>{i.model} — {i.phase3 ? "ثري فاز" : "سنجل فاز"}</option>)}
      </select>
      <div className="grid gap-3 sm:grid-cols-3">{field("inverter", "اسم الانفرتر / الموديل", false)}{field("kw", "قدرة الانفرتر (kW)")}{field("inverters", "عدد الانفرترات")}</div>
      <div className="flex gap-2"><Button type="button" variant={!phase3 ? "default" : "outline"} size="sm" onClick={() => setPhase3(false)}>سنجل فاز</Button><Button type="button" variant={phase3 ? "default" : "outline"} size="sm" onClick={() => setPhase3(true)}>ثري فاز</Button></div>
    </div>
    <div className="space-y-3">
      <h4 className="text-xs font-black">التخزين (اختياري)</h4>
      <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant={!cab ? "default" : "outline"} onClick={() => setCab(false)}>بطاريات</Button><Button type="button" size="sm" variant={cab ? "default" : "outline"} onClick={() => setCab(true)}>كبائن</Button>{["Pylontech", "HiTHIUM"].map((b) => <Button key={b} type="button" size="sm" variant="outline" onClick={() => setF({ ...f, battery: b })}>{b}</Button>)}<Button type="button" size="sm" variant="outline" onClick={() => setF({ ...f, battery: "", batteryKwh: "", batteries: "", batteryV: "", batteryMaxA: "" })}>بدون تخزين</Button></div>
      <div className="grid gap-3 sm:grid-cols-2">{field("battery", cab ? "اسم الكابينة / الموديل" : "اسم البطارية / الموديل", false)}{field("batteryKwh", cab ? "سعة الكابينة (kWh)" : "سعة البطارية (kWh)")}{field("batteries", cab ? "عدد الكبائن" : "عدد البطاريات")}{field("batteryV", "جهد بنك البطاريات الفعلي (V)")}</div>
      {field("batteryMaxA", "أقصى تيار شحن/تفريغ مستمر لكل انفرتر (A) — اختياري")}
    </div>
    <details open={details} onToggle={(e) => setDetails(e.currentTarget.open)} className="border-t border-border pt-3">
      <summary className="cursor-pointer text-xs font-bold">البيانات الكهربائية من الكتالوج</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">{field("voc", "جهد اللوح Voc (V)")}{field("vmp", "جهد اللوح Vmp (V)")}{field("isc", "تيار القصر Isc (A)")}{field("vmin", "أدنى جهد MPPT (V)")}{field("vmax", "أقصى جهد DC للانفرتر (V)")}{field("mppt", "عدد MPPT لكل انفرتر")}</div>
    </details>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit"><Network /> إنشاء مخطط SLD</Button>
  </form>;
}