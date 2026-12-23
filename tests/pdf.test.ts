import { describe, expect, it } from "vitest";
import { PdfWriter } from "../server/export/pdf.js";

async function make(write: (pdf: PdfWriter) => void) {
  const pdf = new PdfWriter("Test", "en");
  write(pdf);
  const file = (await pdf.finish((page, pages) => `${page}/${pages}`)).toString("latin1");
  return { fonts: new Set(file.match(/NotoSans\w*/g)), pages: file.match(/\/Type \/Page\b/g)!.length };
}

describe("PDF writer", () => {
  it("uses a font that has the letters", async () => {
    const { fonts } = await make((pdf) => pdf.field("Name", "Asha आशा ಆಶಾ ஆஷா ఆశా আশা ആശ આશા ਆਸ਼ਾ ଆଶା ₹500"));
    for (const script of ["Devanagari", "Kannada", "Tamil", "Telugu", "Bengali", "Malayalam", "Gujarati", "Gurmukhi", "Oriya"]) expect([...fonts].join()).toContain(script);
  });
  it("starts new pages, also inside a row that is longer than a page", async () => {
    expect((await make((pdf) => pdf.field("Note", "short"))).pages).toBe(1);
    expect((await make((pdf) => { for (let i = 0; i < 100; i++) pdf.field("Note", "short"); })).pages).toBeGreaterThan(2);
    expect((await make((pdf) => pdf.field("Note", "line\n".repeat(150)))).pages).toBeGreaterThan(2);
  });
  it("copes with long words, emoji and control characters", async () => {
    expect((await make((pdf) => pdf.field("x".repeat(300), "🎉\u0000\t\r\n"))).pages).toBe(1);
  });
});
