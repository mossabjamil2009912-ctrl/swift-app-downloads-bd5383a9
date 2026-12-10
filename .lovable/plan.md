# Quote path that copies the customer path

## Goal
Make the app's quote calculator feel exactly like the ACTES customer page: one simple question per screen, big tap buttons, a back arrow, and the same prices, items and formulas from the live CRM (unchanged).

## What the customer path looks like (seen on the shared link)
- Top bar: ACTES logo in the middle and a back arrow only. No step counter, no long forms.
- Title "إنشاء عرض سعر" with a small document icon.
- Screen 1 "اختر نوع النظام": five large stacked buttons — السكني، التجاري، الصناعي، الزراعي، الصحي.
- Each next screen asks ONE thing, for example:
  - "كم تدفع الفاتورة الشهرية بالريال اليمني؟" + one field + "متابعة" (disabled until filled).
  - "اختر نسبة الاستهلاك" with a short hint, then tap-to-choose buttons (⚖️ نهار 50٪ / ليل 50٪، 🌙 نهار 30٪ / ليل 70٪) — tapping moves on, no extra button.
- Footer line on every screen: "سعر الكيلووات: 290 ريال" (live value).
- Faint ACTES logo in the background, light grey-white page.

## Steps
1. Walk every customer path to the end (residential, commercial, medical, and what industrial/agricultural do) and write down each screen's question, choices and wording, including the battery, inverter, extras and final quote screens.
2. Rebuild the quote screens as a one-question-per-screen wizard with the same order, words and choices:
   - Remove the team name/phone screen so the quote opens directly (matches the customer page and your earlier request).
   - Replace sliders, dropdowns and grouped forms with large choice buttons; a choice tap goes straight to the next screen.
   - Back arrow in the top bar returns one screen and keeps answers.
   - Show the live kWh price at the bottom of each screen.
   - Industrial and agricultural behave as they do on the customer page.
3. Keep the final screen: quantities and prices table, then download and share the PDF.
4. Check every path on a phone-size screen and compare totals with the customer page for the same answers.

## Not changing
- Live prices, items and formulas from the CRM, and the quote arithmetic.
- The rest of the app.

## Technical details
- Rework `src/components/crm-quote-flow.tsx` into a screen list (`screens` derived from sector) with one screen rendered at a time; keep `crm-quote.ts`, `crm-math.js`, `crm-catalog*` and the PDF module untouched.
- Saved name/phone (contact preference only) is dropped from the start; remove the team step and its storage read.
- Update existing flow tests only where steps changed; quote value tests stay as they are.
