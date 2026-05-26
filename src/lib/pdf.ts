import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { promises as fs } from "node:fs";
import path from "node:path";
import { EVENT_NAME } from "./constants";

// Sarabun (SIL OFL) is embedded so Thai + Latin names render correctly.
const FONT_DIR = path.join(process.cwd(), "src", "assets", "fonts");
let regularBytes: Buffer | null = null;
let boldBytes: Buffer | null = null;

async function loadFontBytes() {
  if (!regularBytes) {
    regularBytes = await fs.readFile(path.join(FONT_DIR, "Sarabun-Regular.ttf"));
  }
  if (!boldBytes) {
    boldBytes = await fs.readFile(path.join(FONT_DIR, "Sarabun-Bold.ttf"));
  }
  return { regularBytes, boldBytes };
}

export interface NameTagData {
  name: string;
  organization: string;
  referenceCode: string;
  position?: string | null;
}

const INK = rgb(0.11, 0.13, 0.18); // near-black navy
const MUTED = rgb(0.42, 0.45, 0.5);
const PAPER = rgb(1, 1, 1);

/** Find the largest size <= `start` at which `text` fits within `maxWidth`. */
function fitSize(font: PDFFont, text: string, start: number, maxWidth: number, min = 9): number {
  let size = start;
  while (size > min && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 0.5;
  }
  return size;
}

function drawCentered(
  page: PDFPage,
  text: string,
  y: number,
  font: PDFFont,
  size: number,
  color = INK,
) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: (page.getWidth() - width) / 2, y, font, size, color });
}

/**
 * Render a single-page name-tag PDF (105mm × 74mm landscape badge) containing
 * the attendee's name, organization, and reference code.
 */
export async function generateNameTagPdf(data: NameTagData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);

  const { regularBytes, boldBytes } = await loadFontBytes();
  const regular = await pdf.embedFont(regularBytes, { subset: true });
  const bold = await pdf.embedFont(boldBytes, { subset: true });

  // 105mm × 74mm in PDF points (1mm ≈ 2.8346pt).
  const W = 297.6;
  const H = 209.8;
  const page = pdf.addPage([W, H]);
  const margin = 16;
  const contentWidth = W - margin * 2;

  // Card border.
  page.drawRectangle({
    x: 4,
    y: 4,
    width: W - 8,
    height: H - 8,
    borderColor: rgb(0.85, 0.87, 0.9),
    borderWidth: 1,
    color: PAPER,
  });

  // Header band with the event name.
  const headerH = 42;
  page.drawRectangle({ x: 4, y: H - 4 - headerH, width: W - 8, height: headerH, color: INK });
  const eventSize = fitSize(bold, EVENT_NAME, 14, contentWidth);
  drawCentered(page, EVENT_NAME, H - 4 - headerH / 2 - eventSize / 2 + 2, bold, eventSize, PAPER);

  // Attendee name — the focal point.
  const nameSize = fitSize(bold, data.name, 30, contentWidth);
  drawCentered(page, data.name, H - 96, bold, nameSize);

  // Position + organization.
  let cursorY = H - 120;
  if (data.position) {
    const size = fitSize(regular, data.position, 12, contentWidth);
    drawCentered(page, data.position, cursorY, regular, size, MUTED);
    cursorY -= 18;
  }
  const orgSize = fitSize(bold, data.organization, 13, contentWidth);
  drawCentered(page, data.organization, cursorY, bold, orgSize);

  // Reference code chip near the bottom.
  const refLabel = `REF: ${data.referenceCode}`;
  const refSize = 12;
  const refWidth = bold.widthOfTextAtSize(refLabel, refSize);
  const chipPadX = 12;
  const chipW = refWidth + chipPadX * 2;
  const chipH = 22;
  const chipX = (W - chipW) / 2;
  const chipY = 16;
  page.drawRectangle({
    x: chipX,
    y: chipY,
    width: chipW,
    height: chipH,
    color: rgb(0.94, 0.95, 0.97),
    borderColor: rgb(0.8, 0.82, 0.86),
    borderWidth: 1,
  });
  page.drawText(refLabel, {
    x: chipX + chipPadX,
    y: chipY + chipH / 2 - refSize / 2 + 1,
    font: bold,
    size: refSize,
    color: INK,
  });

  return pdf.save();
}
