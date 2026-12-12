/**
 * Builds an A4 PDF from a rendered element. The `[data-pdf-header]` child is repeated at the top of every page and
 * each `[data-pdf-block]` child is kept whole, so a page break never cuts through a table row.
 * Rendering the DOM keeps every supported script (Cyrillic, Arabic) readable without embedding fonts.
 */
export async function elementToPdf(root: HTMLElement): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), M = 28, GAP = 8;
  const ratio = (W - 2 * M) / root.offsetWidth;
  const snap = async (el: HTMLElement) => {
    const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', logging: false });
    return { data: canvas.toDataURL('image/png'), w: el.offsetWidth * ratio, h: el.offsetHeight * ratio };
  };
  const headerEl = root.querySelector<HTMLElement>('[data-pdf-header]');
  const header = headerEl ? await snap(headerEl) : null;
  let y = M;
  const startPage = () => {
    y = M;
    if (header) { pdf.addImage(header.data, 'PNG', M, y, header.w, header.h, 'header', 'FAST'); y += header.h + GAP; }
  };
  startPage();
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-pdf-block]'))) {
    const img = await snap(el);
    if (y + img.h > H - M) { pdf.addPage(); startPage(); }
    pdf.addImage(img.data, 'PNG', M, y, img.w, img.h, undefined, 'FAST');
    y += img.h + GAP;
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { pdf.setPage(i); pdf.setFontSize(8); pdf.text(`${i} / ${pages}`, W - M, H - 12, { align: 'right' }); }
  return pdf.output('blob');
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Hands a generated file to the visitor: the share sheet on touch devices (iOS "Save to Files"), a download elsewhere. */
export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (e) { if ((e as DOMException).name === 'AbortError') return; }
  }
  downloadBlob(blob, filename);
}
