import fs from "fs";
import { createRequire } from "module";
import path from "path";
import PDFDocument from "pdfkit";

/**
 * A small PDF writer: headings, and rows of cells that wrap. PDFs do not fall back to another
 * font when a letter is missing, so this picks a font for each piece of text. People type names
 * and notes in many Indian scripts.
 */

/** [package, subset], in the order they are tried. */
const FONTS = [
  ["noto-sans", "latin"], ["noto-sans", "latin-ext"], ["noto-sans-devanagari", "devanagari"], ["noto-sans-kannada", "kannada"], ["noto-sans-tamil", "tamil"],
  ["noto-sans-telugu", "telugu"], ["noto-sans-malayalam", "malayalam"], ["noto-sans-bengali", "bengali"], ["noto-sans-gujarati", "gujarati"],
  ["noto-sans-gurmukhi", "gurmukhi"], ["noto-sans-oriya", "oriya"], ["noto-sans", "vietnamese"], ["noto-sans", "greek"], ["noto-sans", "cyrillic"],
] as const;

// process.cwd() for the same reason as in server/index.ts.
const { resolve } = createRequire(path.join(process.cwd(), "package.json"));

type Range = [number, number];
let coverage: Range[][] | null = null;
/** The letters each font has. Each package lists them as "U+0900-097F,U+20B9". */
function fontRanges(): Range[][] {
  coverage ??= FONTS.map(([name, subset]) => {
    const lists = JSON.parse(fs.readFileSync(resolve(`@fontsource/${name}/unicode.json`), "utf8")) as Record<string, string>;
    return lists[subset].split(",").map((range) => {
      const [from, to = from] = range.replace("U+", "").split("-");
      return [parseInt(from, 16), parseInt(to, 16)];
    });
  });
  return coverage;
}
const hasAll = (font: number, letter: string) => [...letter].every((char) => fontRanges()[font].some(([from, to]) => char.codePointAt(0)! >= from && char.codePointAt(0)! <= to));

const letters = new Intl.Segmenter("en", { granularity: "grapheme" });

interface Run {
  font: number;
  text: string;
}
function runsOf(text: string): Run[] {
  const runs: Run[] = [];
  for (const { segment } of letters.segment(text)) {
    const last = runs.at(-1);
    if (last && hasAll(last.font, segment)) last.text += segment;
    // A letter that no font has, such as an emoji, is drawn as an empty box.
    else runs.push({ font: Math.max(0, FONTS.findIndex((_, font) => hasAll(font, segment))), text: segment });
  }
  return runs;
}

/** Some locales put narrow spaces in times, and typed text can hold control characters. */
const clean = (text: string) => text.replace(/\r\n?/g, "\n").replace(/[\t\u00a0\u202f]/g, " ").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "");

interface Style {
  size: number;
  bold: boolean;
  color: string;
}
export interface Cell {
  text: string;
  /** Share of the page width. */
  width: number;
  bold?: boolean;
  muted?: boolean;
}

const MARGIN = 48;
const FOOTER = 60;
const GAP = 12;
const INK = "#1c1917";
const MUTED = "#57534e";
const ACCENT = "#0f766e";
const LINE = "#d6d3d1";

export class PdfWriter {
  private readonly doc: PDFKit.PDFDocument;
  private readonly done: Promise<Buffer>;
  private readonly width: number;
  private readonly bottom: number;
  private y = MARGIN;

  constructor(title: string, language: string) {
    this.doc = new PDFDocument({ size: "A4", margin: 0, bufferPages: true, lang: language, displayTitle: true, info: { Title: title, Author: "Travel Saathi" } });
    this.width = this.doc.page.width - 2 * MARGIN;
    this.bottom = this.doc.page.height - FOOTER;
    const chunks: Buffer[] = [];
    this.done = new Promise((finished, failed) => {
      this.doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      this.doc.on("end", () => finished(Buffer.concat(chunks)));
      this.doc.on("error", failed);
    });
  }

  private use(font: number, { size, bold }: Style) {
    const [name, subset] = FONTS[font];
    const key = `${name}-${subset}-${bold ? 700 : 400}-normal`;
    if (!this.fonts.has(key)) {
      this.doc.registerFont(key, resolve(`@fontsource/${name}/files/${key}.woff`));
      this.fonts.add(key);
    }
    return this.doc.font(key).fontSize(size);
  }
  private readonly fonts = new Set<string>();

  private measure(text: string, style: Style): number {
    return runsOf(text).reduce((sum, run) => sum + this.use(run.font, style).widthOfString(run.text), 0);
  }

  private wrap(text: string, width: number, style: Style): string[] {
    const lines: string[] = [];
    for (const paragraph of clean(text).split("\n")) {
      let line = "";
      let used = 0;
      const add = (piece: string, size: number) => {
        if (line && used + size > width) {
          lines.push(line.trimEnd());
          line = "";
          used = 0;
          if (!piece.trim()) return;
        }
        line += piece;
        used += size;
      };
      for (const word of paragraph.split(/( +)/).filter(Boolean)) {
        const size = this.measure(word, style);
        if (size <= width || !word.trim()) add(word, size);
        // Too long for a line of its own, such as a web address.
        else for (const { segment } of letters.segment(word)) add(segment, this.measure(segment, style));
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }

  private draw(text: string, x: number, baseline: number, style: Style) {
    for (const run of runsOf(text)) {
      this.use(run.font, style).fillColor(style.color).text(run.text, x, baseline, { lineBreak: false, baseline: "alphabetic" });
      x += this.doc.widthOfString(run.text);
    }
  }

  private newPage() {
    this.doc.addPage();
    this.y = MARGIN;
  }
  /** Starts a new page unless this much room is left, so a heading is never alone at the bottom. */
  private need(height: number) {
    if (this.y + height > this.bottom) this.newPage();
  }

  private block(text: string, style: Style, before: number, after: number, keepWithNext: number) {
    const lines = this.wrap(text, this.width, style);
    const height = style.size * 1.5;
    if (this.y > MARGIN) this.y += before;
    this.need(lines.length * height + after + keepWithNext);
    for (const line of lines) {
      this.draw(line, MARGIN, this.y + style.size * 1.1, style);
      this.y += height;
    }
    this.y += after;
  }

  title(text: string) {
    this.block(text, { size: 22, bold: true, color: INK }, 0, 2, 0);
  }
  heading(text: string) {
    this.block(text, { size: 16, bold: true, color: ACCENT }, 24, 0, 60);
    this.doc.moveTo(MARGIN, this.y).lineTo(MARGIN + this.width, this.y).lineWidth(1).strokeColor(ACCENT).stroke();
    this.y += 8;
  }
  subheading(text: string) {
    this.block(text, { size: 11.5, bold: true, color: INK }, 12, 3, 36);
  }
  note(text: string) {
    this.block(text, { size: 9.5, bold: false, color: MUTED }, 0, 4, 0);
  }

  /** Cells side by side, with a thin line below. A row moves to the next page as a whole if it can. */
  row(cells: Cell[]) {
    const height = 14;
    const columns = cells.map((cell) => {
      const style: Style = { size: 9.5, bold: cell.bold ?? false, color: cell.muted ? MUTED : INK };
      return { style, lines: this.wrap(cell.text, cell.width * this.width - GAP, style) };
    });
    const count = Math.max(...columns.map((column) => column.lines.length));
    this.need(Math.min(count * height + 8, this.bottom - MARGIN));
    this.y += 4;
    for (let i = 0; i < count; i++) {
      this.need(height);
      let x = MARGIN;
      for (const [index, { style, lines }] of columns.entries()) {
        if (lines[i]) this.draw(lines[i], x, this.y + 10, style);
        x += cells[index].width * this.width;
      }
      this.y += height;
    }
    this.y += 4;
    this.doc.moveTo(MARGIN, this.y).lineTo(MARGIN + this.width, this.y).lineWidth(0.5).strokeColor(LINE).stroke();
  }

  field(label: string, value: string) {
    this.row([{ text: label, width: 0.34, muted: true }, { text: value, width: 0.66 }]);
  }

  finish(footer: (page: number, pages: number) => string): Promise<Buffer> {
    const { count } = this.doc.bufferedPageRange();
    const style: Style = { size: 8.5, bold: false, color: MUTED };
    for (let page = 0; page < count; page++) {
      this.doc.switchToPage(page);
      this.draw(footer(page + 1, count), MARGIN, this.doc.page.height - 30, style);
    }
    this.doc.end();
    return this.done;
  }
}
