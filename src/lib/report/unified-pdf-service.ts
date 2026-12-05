import type { ChartData } from "../astro-engine/calculations";
import type { BTRCandidate, BTRInput } from "../astro-engine/birth-rectification-engine";
import { runKPEngine } from "../astro-engine/kp";
import { buildEvidenceFirstReport } from "./evidence-first-report";
import { buildEvidenceFirstPdf } from "./evidence-first-pdf";
import { buildBTRDossierPdf, type BTRDossierOptions } from "./btr-dossier-pdf";
import { buildPackageDossierPdf, type PackageDossierOptions } from "./package-dossier-pdf";

export type UnifiedPdfRequest =
  | {
      kind: "dossier";
      chart: ChartData;
      options: PackageDossierOptions;
    }
  | {
      kind: "evidence-first";
      chart: ChartData;
      subjectName?: string;
      pdfPassword?: string;
      fixedTimestamp?: string;
    }
  | {
      kind: "btr";
      candidate: BTRCandidate;
      input?: Partial<BTRInput>;
      options?: BTRDossierOptions;
    };

export interface UnifiedPdfResult {
  buffer: Buffer;
  engine: "pdfkit-unified";
  durationMs: number;
  byteLength: number;
  encrypted: boolean;
  watermarked: boolean;
  pageCount?: number;
}

/**
 * Unified serverless-first vector PDFKit generator across all AstroLife PDF routes.
 * Renders pure vector PDFs (North Indian Kundli layout, bundled Noto Sans Latin + Devanagari fonts,
 * optional sample watermarking, and optional password encryption) in under 1 second with zero Chromium dependency.
 */
export async function generateUnifiedPdf(req: UnifiedPdfRequest): Promise<UnifiedPdfResult> {
  const start = Date.now();

  if (req.kind === "evidence-first") {
    const kp = runKPEngine(req.chart);
    const payload = buildEvidenceFirstReport(req.chart, kp);
    const buffer = await buildEvidenceFirstPdf(payload, {
      subjectName: req.subjectName || req.chart.name || "Sacred Seeker",
      chart: req.chart,
      pdfPassword: req.pdfPassword,
      fixedTimestamp: req.fixedTimestamp,
    });
    return {
      buffer,
      engine: "pdfkit-unified",
      durationMs: Date.now() - start,
      byteLength: buffer.length,
      encrypted: Boolean(req.pdfPassword && req.pdfPassword.trim()),
      watermarked: false,
    };
  }

  if (req.kind === "btr") {
    const buffer = await buildBTRDossierPdf(req.candidate, req.input, req.options);
    return {
      buffer,
      engine: "pdfkit-unified",
      durationMs: Date.now() - start,
      byteLength: buffer.length,
      encrypted: Boolean(req.options?.pdfPassword && req.options.pdfPassword.trim()),
      watermarked: false,
    };
  }

  let pageCount = 0;
  const buffer = await buildPackageDossierPdf(req.chart, req.options, (count) => { pageCount = count; });
  return {
    buffer,
    engine: "pdfkit-unified",
    durationMs: Date.now() - start,
    byteLength: buffer.length,
    encrypted: Boolean(req.options.pdfPassword && req.options.pdfPassword.trim()),
    watermarked: Boolean(req.options.isSample),
    pageCount,
  };
}
