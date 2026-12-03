import PDFDocument from "pdfkit";
import { join } from "node:path";
import type { PaperBlock, PaperDocument, PaperOptions } from "./worksheet";

export type PrintImage = { bytes: Buffer; width: number; height: number };

export async function renderWorksheet(document: PaperDocument, options: PaperOptions, images = new Map<string, PrintImage>()) {
  const font = join(process.cwd(), "public", "fonts", "NotoSans-Regular.ttf");
  const doc = new PDFDocument({ autoFirstPage: false, size: options.paper, margin: 0, font,
    info: { Title: options.title || document.title, Author: "Sân Chơi" } });
  const output = new Promise<Buffer>((resolve, reject) => {
    const buffers: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => buffers.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", reject);
  });
  const accent = options.colour ? "#24555a" : "#242424";
  const border = options.colour ? "#aec4bf" : "#aaaaaa";
  const fontSize = Number(options.fontSize);
  const margin = 36;
  const lineGap = 1;
  const answerSpace = Math.max(20, fontSize + 5);
  const title = options.title || document.title;
  let page = 0, y = margin;
  const width = () => doc.page.width - 2 * margin;
  const bottom = () => doc.page.height - 45;

  function height(text: string, size: number, area: number) {
    return text ? doc.fontSize(size).heightOfString(text, { width: area, lineGap }) : 0;
  }
  function text(value: string, x: number, top: number, area: number, size: number, ink = "#222222") {
    doc.fillColor(ink).fontSize(size).text(value, x, top, { width: area, lineGap });
    return top + height(value, size, area);
  }
  function newPage(first: boolean) {
    doc.addPage();
    page++;
    y = margin;
    doc.moveTo(margin, bottom() + 9).lineTo(doc.page.width - margin, bottom() + 9).strokeColor(border).stroke();
    text(`Sân Chơi · ${document.heading}`, margin, bottom() + 14, width() - 47, 9, accent);
    doc.fillColor(accent).fontSize(9).text(`Trang ${page}`, doc.page.width - margin - 47, bottom() + 14, { width: 47, align: "right" });
    y = text(first ? document.heading : title, margin, y, width(), 10, accent) + 6;
    if (!first) return;
    y = text(title, margin, y, width(), 21, accent) + 8;
    if (options.version === "worksheet" && (document.showStudentFields ?? document.heading !== "Giáo án")) {
      const fields = `Họ tên ${options.student || "____________________"}     Lớp ${options.className || "________"}     Ngày ${options.date || "________"}`;
      y = text(fields, margin, y, width(), Math.min(12, fontSize)) + 7;
    }
    if (options.instructions) y = text(options.instructions, margin, y, width(), fontSize) + 7;
    y += 3;
  }

  function measure(block: PaperBlock, area: number) {
    const figures = block.figures ?? [];
    const cols = figures.length === 1 ? 1 : Math.min(4, figures.length);
    const photo = cols === 1 ? (block.card ? 80 : 143) : 74;
    const colWidth = cols === 0 ? area : (area - (cols - 1) * 8) / cols;
    const rows = [];
    for (let i = 0; i < figures.length; i += cols) {
      const visible = figures.slice(i, i + cols);
      rows.push({ figures: visible, captionHeight: Math.max(0, ...visible.map(figure => height(figure.label ?? "", 9, colWidth))) });
    }
    const cell = block.grid ? Math.min(19, area / block.grid.width) : 0;
    const total = height(block.heading ?? "", fontSize + 1, area) + (block.heading ? 3 : 0) +
      height(block.text ?? "", fontSize, area) + (block.text ? 3 : 0) +
      rows.reduce((sum, row) => sum + photo + row.captionHeight + 6, 0) +
      (block.grid ? cell * block.grid.height + 6 : 0) + (block.lines ?? 0) * answerSpace + 6;
    return { total, rows, colWidth, photo, cell };
  }

  function draw(block: PaperBlock, x: number, top: number, area: number, layout = measure(block, area)) {
    let rowY = top;
    if (block.heading) rowY = text(block.heading, x, rowY, area, fontSize + 1, accent) + 3;
    if (block.text) rowY = text(block.text, x, rowY, area, fontSize) + 3;
    for (const row of layout.rows) {
      row.figures.forEach((figure, i) => {
        const image = images.get(figure.path);
        const imageX = x + i * (layout.colWidth + 8);
        if (image) {
          const scale = Math.min(layout.colWidth / image.width, layout.photo / image.height);
          const actualWidth = image.width * scale, actualHeight = image.height * scale;
          const cx = imageX + (layout.colWidth - actualWidth) / 2;
          doc.image(image.bytes, cx, rowY, { width: actualWidth, height: actualHeight });
          figure.pins?.forEach(pin => {
            const px = cx + actualWidth * pin.x / 100, py = rowY + actualHeight * pin.y / 100;
            doc.circle(px, py, 6).fillAndStroke("#ffffff", "#222222");
            doc.fontSize(8).fillColor("#222222").text(pin.id, px - 5, py - 5, { width: 10, align: "center", lineBreak: false });
          });
        } else {
          doc.rect(imageX, rowY, layout.colWidth, layout.photo).strokeColor(border).stroke();
          text("Hình ảnh chưa tải được", imageX + 5, rowY + 8, layout.colWidth - 10, 9);
        }
        if (figure.label) text(figure.label, imageX, rowY + layout.photo, layout.colWidth, 9);
      });
      rowY += layout.photo + row.captionHeight + 6;
    }
    if (block.grid) {
      const step = layout.cell;
      for (const cell of block.grid.cells) {
        const cx = x + cell.column * step;
        const cy = rowY + cell.row * step;
        const square = doc.rect(cx, cy, step, step);
        if (cell.marked) square.fillAndStroke(options.colour ? "#dbece7" : "#dddddd", border);
        else square.strokeColor(border).stroke();
        if (cell.number) doc.fontSize(6).fillColor(accent).text(cell.number, cx + 1, cy + 1, { lineBreak: false });
        if (cell.value) doc.fontSize(10).fillColor("#222222").text(cell.value, cx, cy + 4, { width: step, align: "center", lineBreak: false });
      }
      rowY += step * block.grid.height + 6;
    }
    for (let i = 0; i < (block.lines ?? 0); i++) {
      rowY += answerSpace;
      doc.moveTo(x, rowY - 3).lineTo(x + area, rowY - 3).strokeColor(border).stroke();
    }
  }

  newPage(true);
  if (document.cards) {
    const area = (width() - 12) / 2;
    for (let i = 0; i < document.blocks.length; i += 2) {
      const row = document.blocks.slice(i, i + 2);
      const rowHeight = Math.max(104, ...row.map(block => measure(block, area - 20).total + 16));
      if (y + rowHeight > bottom()) newPage(false);
      row.forEach((block, index) => {
        const x = margin + index * (area + 12);
        doc.roundedRect(x, y, area, rowHeight, 5).strokeColor(border).stroke();
        draw(block, x + 10, y + 8, area - 20);
      });
      y += rowHeight + 11;
    }
  } else {
    const capacity = bottom() - margin - height(title, 10, width()) - 6;
    const blocks = document.blocks.flatMap((block, index) => {
      if (!block.text || measure(block, width()).total <= capacity) return [block];
      const { heading, text, ...rest } = block;
      const overhead = measure({ ...rest, heading }, width()).total + 3;
      const space = Math.max(fontSize * 3, capacity - overhead);
      const firstSpace = index === 0 ? Math.max(fontSize * 3, Math.min(space, bottom() - y - overhead)) : space;
      const chunks: string[] = [];
      let chunk = "";
      for (const word of text.match(/\r?\n|\S+[^\S\r\n]*/gu) ?? []) {
        if (chunk.trim() && height(chunk + word, fontSize, width()) > (chunks.length ? space : firstSpace)) {
          chunks.push(chunk.trim());
          chunk = "";
        }
        chunk += word;
      }
      if (chunk.trim()) chunks.push(chunk.trim());
      return chunks.map((text, index) => ({ ...(index === 0 && { heading }),
        ...(index === chunks.length - 1 && rest), text }));
    }).map(block => ({ block, layout: measure(block, width()) }));
    const sectionHeading = ({ heading, text, figures, grid, lines }: PaperBlock) => heading && !text && !figures?.length && !grid && !lines;
    const pages = [{ blocks: [] as typeof blocks, used: 0, capacity: bottom() - y }];
    for (const [index, item] of blocks.entries()) {
      let current = pages[pages.length - 1];
      const next = blocks[index + 1];
      const keepWithNext = next && sectionHeading(item.block) && item.layout.total + next.layout.total <= capacity ? next.layout.total : 0;
      if (current.used + item.layout.total + keepWithNext > current.capacity) {
        current = { blocks: [], used: 0, capacity };
        pages.push(current);
      }
      current.blocks.push(item);
      current.used += item.layout.total;
    }
    if (pages.length > 1) {
      const [previous, last] = pages.slice(-2);
      while (last.used < last.capacity / 4 && previous.blocks.length > 1) {
        const lead = previous.blocks.at(-2)!;
        const count = sectionHeading(lead.block) ? 2 : 1;
        const moved = previous.blocks.slice(-count);
        const total = moved.reduce((sum, item) => sum + item.layout.total, 0);
        if (previous.used - total < last.used + total || last.used + total > last.capacity) break;
        last.blocks.unshift(...previous.blocks.splice(-count));
        previous.used -= total;
        last.used += total;
      }
    }
    for (const [index, page] of pages.entries()) {
      if (index > 0) newPage(false);
      for (const { block, layout } of page.blocks) {
        draw(block, margin, y, width(), layout);
        y += layout.total;
      }
    }
  }
  doc.end();
  return output;
}
