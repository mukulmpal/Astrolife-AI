import * as fs from "fs";
import * as path from "path";
import type PDFDocument from "pdfkit";

type PDFDoc = InstanceType<typeof PDFDocument>;

export interface AstroLifePdfFontSet {
  bodyFont: string;
  boldFont: string;
  devanagariFont: string;
  hasBundledNotoBody: boolean;
  hasBundledNotoDevanagari: boolean;
}

const BUNDLED_FONT_DIR = path.join(process.cwd(), "src", "assets", "fonts");

const BODY_FONT_CANDIDATES = [
  path.join(BUNDLED_FONT_DIR, "NotoSans-Regular.ttf"),
  "/System/Library/Fonts/Supplemental/Arial.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
];

const BOLD_FONT_CANDIDATES = [
  path.join(BUNDLED_FONT_DIR, "NotoSans-Bold.ttf"),
  path.join(BUNDLED_FONT_DIR, "NotoSans-Regular.ttf"),
  "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
];

const DEVANAGARI_FONT_CANDIDATES = [
  path.join(BUNDLED_FONT_DIR, "NotoSansDevanagari-Regular.ttf"),
  path.join(BUNDLED_FONT_DIR, "NotoSans-Regular.ttf"),
  "/System/Library/Fonts/Kohinoor.ttc",
  "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf",
];

function firstExistingPath(candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export function resolveBundledFontPaths(): {
  bodyPath?: string;
  boldPath?: string;
  devanagariPath?: string;
} {
  return {
    bodyPath: firstExistingPath(BODY_FONT_CANDIDATES),
    boldPath: firstExistingPath(BOLD_FONT_CANDIDATES),
    devanagariPath: firstExistingPath(DEVANAGARI_FONT_CANDIDATES),
  };
}

/**
 * Registers bundled open-source Noto Sans (Latin + Devanagari) fonts onto a PDFKit document.
 * Always falls back gracefully to Helvetica so PDF generation never throws even if font files are absent.
 */
export function registerAstroLifeFonts(doc: PDFDoc, customBodyPath?: string): AstroLifePdfFontSet {
  const resolved = resolveBundledFontPaths();
  const bodyPath = customBodyPath && fs.existsSync(customBodyPath) ? customBodyPath : resolved.bodyPath;
  const boldPath = resolved.boldPath;
  const devaPath = resolved.devanagariPath;

  let bodyFont = "Helvetica";
  let boldFont = "Helvetica-Bold";
  let devanagariFont = "Helvetica";

  if (bodyPath) {
    try {
      doc.registerFont("AstroBody", bodyPath);
      bodyFont = "AstroBody";
    } catch {
      bodyFont = "Helvetica";
    }
  }

  if (boldPath) {
    try {
      doc.registerFont("AstroBold", boldPath);
      boldFont = "AstroBold";
    } catch {
      boldFont = bodyFont;
    }
  }

  if (devaPath) {
    try {
      if (devaPath.endsWith(".ttc")) {
        doc.registerFont("AstroDevanagari", devaPath, "KohinoorDevanagari-Regular");
      } else {
        doc.registerFont("AstroDevanagari", devaPath);
      }
      devanagariFont = "AstroDevanagari";
    } catch {
      devanagariFont = bodyFont;
    }
  }

  doc.font(bodyFont);

  return {
    bodyFont,
    boldFont,
    devanagariFont,
    hasBundledNotoBody: Boolean(bodyPath && bodyPath.includes("NotoSans")),
    hasBundledNotoDevanagari: Boolean(devaPath && devaPath.includes("Devanagari")),
  };
}

export function containsDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function buildPdfSecurityOptions(pdfPassword?: string): Record<string, unknown> {
  const clean = typeof pdfPassword === "string" ? pdfPassword.trim() : "";
  if (!clean) return {};
  return {
    userPassword: clean,
    ownerPassword: `${clean}-astrolife-vault`,
    permissions: {
      printing: "highResolution",
      modifying: false,
      copying: false,
      annotating: false,
      fillingForms: false,
      contentAccessibility: true,
      documentAssembly: false,
    },
  };
}

export function stampDiagonalWatermark(
  doc: PDFDoc,
  text = "ASTROLIFE SAMPLE PREVIEW • UNLOCK FULL DOSSIER"
): void {
  doc.save();
  doc.fontSize(26).fillColor("#B8860B").opacity(0.13);
  doc.rotate(-35, { origin: [297, 420] });
  doc.text(text, 20, 410, { align: "center", width: 550 });
  doc.restore();
}
