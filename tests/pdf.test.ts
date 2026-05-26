import { describe, it, expect } from "vitest";
import { generateNameTagPdf } from "@/lib/pdf";

function pdfHeader(bytes: Uint8Array) {
  return Buffer.from(bytes.subarray(0, 5)).toString();
}

describe("name-tag PDF generation", () => {
  it("renders a valid PDF document", async () => {
    const bytes = await generateNameTagPdf({
      name: "Jane Doe",
      organization: "Acme Co.",
      position: "Engineer",
      referenceCode: "REG-7G4K2P9Q",
    });
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(pdfHeader(bytes)).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });

  it("handles Thai characters via the embedded font", async () => {
    const bytes = await generateNameTagPdf({
      name: "สมชาย ใจดี",
      organization: "บริษัท ตัวอย่าง จำกัด",
      position: "วิศวกร",
      referenceCode: "REG-ABCDEFGH",
    });
    expect(pdfHeader(bytes)).toBe("%PDF-");
  });

  it("handles very long names/orgs and a missing position without throwing", async () => {
    const bytes = await generateNameTagPdf({
      name: "A Very Long Attendee Name That Should Be Shrunk To Fit The Tag",
      organization: "An Extremely Long Organization Name That Also Needs To Fit Nicely",
      position: null,
      referenceCode: "REG-ZZZZ2222",
    });
    expect(pdfHeader(bytes)).toBe("%PDF-");
  });
});
