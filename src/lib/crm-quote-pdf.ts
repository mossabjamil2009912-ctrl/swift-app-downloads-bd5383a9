/** Generate a real PDF file (Arabic is rendered by the browser), not a print dialog. */
export async function createCrmQuotePdf(element: HTMLElement): Promise<File> {
  await document.fonts.ready;
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
  const clone = element.cloneNode(true) as HTMLElement;
  clone.removeAttribute("data-testid");
  clone.style.position = "absolute";
  clone.style.left = "-10000px";
  clone.style.width = "800px";
  clone.style.maxWidth = "none";
  clone.style.direction = "rtl";
  document.body.appendChild(clone);
  let canvas: HTMLCanvasElement;
  try { canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: getComputedStyle(element).backgroundColor }); }
  finally { clone.remove(); }
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const width = 190;
  const pageHeight = 277;
  const slicePixels = Math.floor(pageHeight * canvas.width / width);
  for (let top = 0; top < canvas.height; top += slicePixels) {
    if (top) pdf.addPage();
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = Math.min(slicePixels, canvas.height - top);
    const ctx = slice.getContext("2d");
    if (!ctx) throw new Error("تعذر تجهيز ملف العرض.");
    ctx.drawImage(canvas, 0, top, canvas.width, slice.height, 0, 0, slice.width, slice.height);
    pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", 10, 10, width, slice.height * width / canvas.width);
  }
  return new File([pdf.output("blob")], `ACTES-Quote-${new Date().toISOString().slice(0, 10)}.pdf`, { type: "application/pdf" });
}

export function downloadCrmQuote(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}