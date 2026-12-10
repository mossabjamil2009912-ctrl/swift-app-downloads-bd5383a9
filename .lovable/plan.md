# Quote path that copies the customer path exactly

## Goal
The app's "طلب عرض سعر" becomes a screen-for-screen copy of the ACTES customer page: same order of screens, same questions, same buttons and wording, same look, and the same live prices, items and formulas from the CRM.

## Source of truth
The customer page itself. Its published screen code (the customer quote screen) is readable, so every branch is copied from it, not guessed. Screens already confirmed by walking the page:

```text
Home ──> "اختر نوع النظام" (5 big buttons)
 ├─ السكني
 │   1 كم تدفع الفاتورة الشهرية بالريال اليمني؟  [field] [متابعة — off until filled]
 │   2 اختر نسبة الاستهلاك + hint: ⚖️ 50/50 · 🌙 30/70  (tap = next)
 │   3 Result card: [عرض السعر] [متابعة الشراء] [الرجوع للبداية]
 ├─ التجاري
 │   1 ما متوسط استهلاكك للطاقة؟ فاتورة شهرية (ريال) · استهلاك (كيلووات) · استهلاك الديزل (لتر) · إدخال المنظومة
 │   2 the chosen amount  (kWh: يومي / بالساعة with load periods من–إلى)
 │   3 ما هو مصدر الكهرباء الحالي لديك؟ لدي منظومة سابقة · لدي مولد أو كهرباء · لا يوجد
 │     ├ منظومة سابقة → أدخل بيانات منظومتك السابقة (ألواح، إنفرترات، بطاريات اختياري) [متابعة] [تخطي البطاريات]
 │     └ مولد/كهرباء → كم تريد أن تستغني عن المولد أو الكهرباء؟ … الاستغناء نهائياً (100٪) …
 │   4 نسبة الاستهلاك: ☀️ 70/30 · ⚖️ 50/50 · 🌙 30/70 · 🕒 حسب ساعات التشغيل
 │     + note "تمت مراعاة منظومة سابقة: …"
 │   5 Result card (same three buttons)
 ├─ الصحي
 │   1 نوع المنشأة: مستشفى · مركز أشعة · عيادة
 │   2 devices with − / + counters (e.g. MRI 1.5T/3T, CT 16/64/128 with peak and standby kW) [متابعة]
 │   … then the commercial-style steps and the result card
 ├─ الصناعي  → "قريباً — ما زال تحت الإعداد والتجهيز" + contact 770229994
 └─ الزراعي  → same "قريباً" screen
Result: "عرض السعر" opens the quantities and prices sheet with تحميل / مشاركة PDF,
        and item extras (التأريض، الهياكل/قواعد التثبيت، لوحة AC Grid for HV) adjustable there.
Footer on every screen: "سعر الكيلووات: <live> ريال". Top bar: back arrow + ACTES logo.
```

## Steps
1. Transcribe the full customer screen code into a written screen map: every branch, question, option, hint, error message, enable/disable rule and the result sheet. Fill the "…" parts above from it (medical after devices, commercial "إدخال المنظومة", diesel, hourly periods, per-item quantity +/− on the sheet).
2. Rebuild the app's quote screens to that map, one question per screen, big stacked buttons, a choice tap moves on, back arrow keeps answers, live kWh price footer, faint ACTES logo background — same styling as the customer page.
3. Remove the app's extra team name/phone screen so the quote opens directly, as on the customer page.
4. Result card with the same three buttons; the quote sheet with download and share PDF.
5. Check every branch on a phone-size screen and compare totals against the customer page for identical answers.

## Not changing
- The live CRM prices, items and formulas; the rest of the app.

## Technical details
- Reference: the customer page's published QuoteBuilder bundle, prettified in /tmp for transcription; nothing is copied into the project from it except wording and flow.
- Rework `src/components/crm-quote-flow.tsx` into a screen state machine (screen id + answers), keeping `crm-quote.ts`, `crm-math.js`, `crm-catalog*`, `crm-quote-pdf.ts` as the calculation source; add logic only where a customer branch (diesel, hourly periods, previous system, generator replacement %) needs inputs the current module lacks, ported from the same CRM formulas.
- Tests: one per new branch computation, expected values taken from the customer page's results.
