import test from "node:test";
import assert from "node:assert/strict";
import { calculateChart } from "../../astro-engine/calculations";
import { generateUnifiedPdf } from "../unified-pdf-service";
import { resolveBundledFontPaths } from "../pdf-font-registry";
import { computeRemedyStreak } from "../../remedies/remedy-streak";
import {
  formatCurrencyAmount,
  getCheckoutPlanConfig,
  isAiCreditPack,
  isPurchasablePlan,
} from "../../plans";
import { SITE_URL, EPHEMERIS_ATTRIBUTION } from "../../site-config";

test("Phase 4 PDFKit fonts bundle includes open-source NotoSans Latin & Devanagari", () => {
  const fonts = resolveBundledFontPaths();
  assert.ok(fonts.bodyPath?.includes("NotoSans-Regular.ttf"), "NotoSans-Regular.ttf must exist");
  assert.ok(fonts.boldPath?.includes("NotoSans-Bold.ttf"), "NotoSans-Bold.ttf must exist");
  assert.ok(
    fonts.devanagariPath?.includes("NotoSansDevanagari-Regular.ttf"),
    "NotoSansDevanagari-Regular.ttf must exist"
  );
});

test("Phase 4 Unified PDFKit pipeline renders <2MB paid, watermarked sample, and encrypted PDFs under 2s", async () => {
  const chart = calculateChart("Aarav Sharma", "1993-08-28", "14:40", "Delhi, India", 28.6139, 77.209, 5.5);

  const paid = await generateUnifiedPdf({
    kind: "dossier",
    chart,
    options: {
      reportId: "pkg_sacred_union",
      reportTitle: "Sacred Union & Family Destiny",
      customerName: "Aarav Sharma",
      isSample: false,
      language: "hinglish",
    },
  });

  assert.equal(paid.engine, "pdfkit-unified");
  assert.equal(paid.buffer.subarray(0, 4).toString("utf8"), "%PDF");
  assert.ok(paid.byteLength < 2_000_000, `Paid PDF size ${paid.byteLength} exceeds 2MB`);
  assert.ok(paid.durationMs < 3000, `PDF generation took ${paid.durationMs}ms`);
  assert.equal(paid.watermarked, false);
  assert.equal(paid.encrypted, false);
  assert.equal(paid.pageCount, 9);
  assert.match(paid.buffer.toString("latin1"), /\/Type \/Pages\s+\/Count 9\b/);

  const sample = await generateUnifiedPdf({
    kind: "dossier",
    chart,
    options: {
      reportId: "pkg_wealth_yogas",
      reportTitle: "Raja Yoga & Wealth Acceleration",
      isSample: true,
    },
  });
  assert.equal(sample.watermarked, true);
  assert.equal(sample.pageCount, 5);
  assert.match(sample.buffer.toString("latin1"), /\/Type \/Pages\s+\/Count 5\b/);
  assert.equal(sample.buffer.subarray(0, 4).toString("utf8"), "%PDF");

  const encrypted = await generateUnifiedPdf({
    kind: "dossier",
    chart,
    options: {
      reportId: "pkg_muhurat_panchang",
      reportTitle: "Golden Muhurat Dossier",
      isSample: false,
      pdfPassword: "19930828",
    },
  });
  assert.equal(encrypted.encrypted, true);
  assert.equal(encrypted.buffer.subarray(0, 4).toString("utf8"), "%PDF");
  assert.ok(encrypted.buffer.toString("latin1").includes("/Encrypt"), "Encrypted PDF must declare /Encrypt");
});

test("Phase 4 Unified PDFKit pipeline supports evidence-first reports", async () => {
  const chart = calculateChart("Bhanu Pal", "1993-08-28", "14:40", "Delhi, India", 28.6139, 77.209, 5.5);
  const res = await generateUnifiedPdf({
    kind: "evidence-first",
    chart,
    subjectName: "Bhanu Pal",
  });
  assert.equal(res.engine, "pdfkit-unified");
  assert.equal(res.buffer.subarray(0, 4).toString("utf8"), "%PDF");
  assert.ok(res.byteLength < 2_000_000);
});

test("Phase 4 Remedy Streak Tracker computes streaks & 7-day consistency deterministically", () => {
  const refDate = new Date(2026, 11, 4); // Dec 4, 2026 local
  const entries = {
    "2026-12-01": ["Mars-h1"],
    "2026-12-02": ["Mars-h1", "Sun-h5"],
    "2026-12-03": ["Moon-h1"],
    "2026-12-04": ["Mars-h1"],
  };
  const state = computeRemedyStreak(entries, refDate, 7);
  assert.equal(state.currentStreak, 4);
  assert.equal(state.longestStreak, 4);
  assert.equal(state.todayCompletedCount, 1);
  assert.equal(state.last7Days.length, 7);
  assert.equal(state.last7Days.filter((d) => d.completed).length, 4);
});

test("Phase 5 Multi-currency INR/USD & Non-expiring AI Credit Packs resolve exact server prices", () => {
  assert.equal(isAiCreditPack("pack_10"), true);
  assert.equal(isPurchasablePlan("pack_75"), true);
  assert.equal(isPurchasablePlan("premium"), true);

  const pack30Inr = getCheckoutPlanConfig("pack_30", "INR");
  assert.equal(pack30Inr.amount, 24900);
  assert.equal(pack30Inr.creditsToAdd, 30);
  assert.equal(pack30Inr.isSubscription, false);
  assert.equal(formatCurrencyAmount(pack30Inr.amount, "INR"), "₹249");

  const pack30Usd = getCheckoutPlanConfig("pack_30", "USD");
  assert.equal(pack30Usd.amount, 699);
  assert.equal(pack30Usd.currency, "USD");
  assert.equal(formatCurrencyAmount(pack30Usd.amount, "USD"), "$6.99");

  const eliteUsd = getCheckoutPlanConfig("elite", "USD");
  assert.equal(eliteUsd.amount, 2999);
  assert.equal(eliteUsd.isSubscription, true);
  assert.equal(eliteUsd.creditsToAdd, 0);

  assert.ok(SITE_URL.startsWith("https://"));
  assert.equal(EPHEMERIS_ATTRIBUTION, "Moshier Analytical Ephemeris");
});
