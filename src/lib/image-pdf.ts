// A PDF made of full-page A4 pictures, written by hand (no library). Text stays part of the picture on purpose:
// PDF text tools break Bangla conjuncts, the browser's canvas draws them correctly.

export type PdfPage = { jpeg: Blob; width: number; height: number };

const A4 = { w: 595.28, h: 841.89 }; // points

/** Text for the document info as UTF-16BE hex, the only way old PDF readers show Bangla titles. */
const hexText = (s: string) => `<FEFF${Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("").toUpperCase()}>`;

export async function imagesToPdf(pages: PdfPage[], title: string): Promise<Blob> {
  const parts: BlobPart[] = [];
  const offsets: number[] = [];
  let size = 0;
  const add = (p: string | Blob) => { parts.push(p); size += typeof p === "string" ? p.length : p.size; }; // strings are ASCII only
  const object = (id: number, body: string, stream?: string | Blob) => {
    offsets[id] = size;
    add(`${id} 0 obj\n${body}\n`);
    if (stream !== undefined) { add("stream\n"); add(stream); add("\nendstream\n"); }
    add("endobj\n");
  };

  add("%PDF-1.4\n");
  const first = 4; // 1 catalog, 2 page tree, 3 info, then page + content + picture for each page
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 3} 0 R`).join(" ")}] >>`);
  object(3, `<< /Title ${hexText(title)} >>`);
  pages.forEach((p, i) => {
    const id = first + i * 3;
    const draw = `q ${A4.w} 0 0 ${A4.h} 0 0 cm /P Do Q`;
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /P ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, `<< /Length ${draw.length} >>`, draw);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.size} >>`, p.jpeg);
  });
  const start = size, count = offsets.length;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) add(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
