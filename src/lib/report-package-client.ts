import type { ChartData } from "./astro-engine/calculations";

export interface PackageDossierMeta {
  id: string;
  title: string;
  shortTitle: string;
  tagline: string;
  pages: string;
  badge: string;
  color: string;
  engines: string[];
}

export const POWER_BUNDLE_DOSSIERS: PackageDossierMeta[] = [
  {
    id: "hindi_3p_complete",
    title: "📜 संपूर्ण कुंडली, गोचर एवं उपाय (3-Page Hindi)",
    shortTitle: "3-Page Hindi Dossier",
    tagline: "D1/D9/D10, Navtara Chakra, Career vs Business, 2-Year Gochar & Bhagya Remedies.",
    pages: "3-page Dossier",
    badge: "Hindi Quick Dossier",
    color: "#8B4513",
    engines: ["D1/D9/D10 Table", "9-Planet Navtara", "Career vs Business", "2-Year Gochar", "Bhagya & Lal Kitab"],
  },
  {
    id: "pkg_union_family",
    title: "💍 Sacred Union & Family Destiny Pack",
    shortTitle: "Sacred Union & Vivah",
    tagline: "4-in-1 Suite: Kundali Milan, Vivah Timing, Family Karma & Mangal Dosha.",
    pages: "24-page Dossier",
    badge: "Top Marital Pack",
    color: "#E11D48",
    engines: ["Ashtakoota 36-Guna", "D-9 Navamsha Partner", "Family Karma Synastry", "Mangal Dosha Mitigation", "Vivah Timing Windows"],
  },
  {
    id: "pkg_wealth_yogas",
    title: "👑 Raja Yoga & Wealth Acceleration Suite",
    shortTitle: "Raja Yoga & Wealth",
    tagline: "4-in-1 Suite: 300+ Classical Yogas, KP Sub-Lord, Numerology & Transit Purchase.",
    pages: "24-page Dossier",
    badge: "High Net-Worth",
    color: "#B8860B",
    engines: ["300+ Classical Yogas", "KP Sub-Lord Career", "Vedic Numerology", "Asset Purchase Timing", "Quarterly Expansion"],
  },
  {
    id: "pkg_bio_remedies",
    title: "🛡️ Bio-Vedic Protection & Sacred Remedy Vault",
    shortTitle: "Bio-Vedic Remedies",
    tagline: "4-in-1 Vault: Advance Gemstone, Astro Dot Therapy, Astro-Tattoo & Lal Kitab.",
    pages: "24-page Dossier",
    badge: "Energy Shield",
    color: "#16A34A",
    engines: ["Gemstone & Rudraksha", "Palm Dot Therapy", "Sacred Mauli Timings", "Astro-Tattoo Geometry", "Lal Kitab Rin Upay"],
  },
  {
    id: "pkg_space_destiny",
    title: "🏡 Space Energy, Palmistry & Destiny Calibration",
    shortTitle: "Astro-Vastu & Space",
    tagline: "4-in-1 Suite: Astro-Vastu Radar, Samudrika Palmistry, BTR & 1-Year Transit Forecast.",
    pages: "24-page Dossier",
    badge: "High Diagnostic",
    color: "#0284C7",
    engines: ["16-Zone Astro-Vastu", "Samudrika Palm Lines", "Mathematical BTR", "1-Year Transit & Sade Sati", "Energy Harmonization"],
  },
  {
    id: "pkg_stock_trading",
    title: "📈 Stock Market, Trading & Speculation Pack",
    shortTitle: "Stock & Market Speculation",
    tagline: "4-in-1 Suite: Sarvatobhadra Hit Radar, Ashtakavarga 337-Bindus, 5th/11th House Speculation.",
    pages: "24-page Dossier",
    badge: "Trader Speculation",
    color: "#059669",
    engines: ["Sarvatobhadra Vedha Rays", "5th/11th House Matrix", "Ashtakavarga 337 Heatmap", "Rahu/Mercury Greed Filter", "Intraday Muhurat"],
  },
  {
    id: "pkg_jaimini_soul",
    title: "🧘 Jaimini Soul Blueprint & Karmic Mission",
    shortTitle: "Jaimini Soul Blueprint",
    tagline: "4-in-1 Suite: Atmakaraka Soul Purpose, Karakamsa Lagna, Chara Dasha & Arudha Lagna.",
    pages: "24-page Dossier",
    badge: "Soul Awakening",
    color: "#7C3AED",
    engines: ["Atmakaraka Soul Matrix", "Karakamsa Ishta Devata", "Arudha Lagna (AL/A10)", "Chara Dasha Timelines", "Karmic Blockage Upay"],
  },
  {
    id: "pkg_ayurvedic_medical",
    title: "⚕️ Ayurvedic Medical & Psychological Vitality Shield",
    shortTitle: "Ayurvedic Medical & Vitality",
    tagline: "4-in-1 Suite: Medical Astrology, Tridosha Balance, Cognitive Stress & Astro-Sound Hz.",
    pages: "24-page Dossier",
    badge: "Vitality & Longevity",
    color: "#0891B2",
    engines: ["6th/8th/12th Organ Audit", "Tridosha Vata/Pitta/Kapha", "Moon/Mercury Stress Map", "Herbal Decoctions", "Solfeggio Planetary Hz"],
  },
  {
    id: "pkg_muhurat_panchang",
    title: "⚡ Golden Muhurat & Auspicious Decision Suite",
    shortTitle: "Golden Muhurat Suite",
    tagline: "4-in-1 Suite: Instant Prashna, Choghadiya & Hora Radar, Transit Purchase & Tithi Audit.",
    pages: "24-page Dossier",
    badge: "Perfect Timing",
    color: "#D97706",
    engines: ["Instant Binary Prashna", "24-Hour Hora & Choghadiya", "Contracts & Legal Muhurat", "Rahu/Gulika Kaal Radar", "Tithi Synchronization"],
  },
];

export async function downloadPackageDossierPDF(
  chart: ChartData,
  packageId: string,
  packageTitle: string,
  extraOptions?: { gender?: string }
): Promise<void> {
  // Open window synchronously before await fetch so browsers don't block the popup
  const printWin = window.open("about:blank", "_blank");
  if (printWin) {
    printWin.document.write(
      `<!doctype html><html><body style="background:#0c0b09;color:#e5c985;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="text-align:center;"><div style="font-size:20px;margin-bottom:8px;">✦ Preparing Masterwork Dossier...</div><div style="font-size:13px;color:#b8b0a0;">Rendering A4 Vedic pages</div></div></body></html>`
    );
  }

  let response: Response;
  try {
    const resolvedGender =
      extraOptions?.gender ?? (chart as ChartData & { gender?: string })?.gender;
    response = await fetch("/api/reports/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId: packageId,
        reportTitle: packageTitle,
        chart,
        gender: resolvedGender,
        customer: {
          name: chart.name || "Sacred Seeker",
          ...(resolvedGender ? { gender: resolvedGender } : {}),
        },
        isSample: false,
        format: "html",
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error((err as { error?: string; detail?: string }).error || (err as { detail?: string }).detail || "Package dossier generation failed on server");
    }

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("text/html")) {
      const html = await response.text();
      if (printWin && !printWin.closed) {
        printWin.document.open();
        printWin.document.write(html);
        printWin.document.close();
        setTimeout(() => {
          try { printWin.print(); } catch {}
        }, 600);
      } else {
        const htmlBlob = new Blob([html], { type: "text/html;charset=utf-8" });
        const htmlUrl = URL.createObjectURL(htmlBlob);
        window.location.assign(htmlUrl);
        setTimeout(() => URL.revokeObjectURL(htmlUrl), 30_000);
      }
      return;
    }

    if (printWin && !printWin.closed) printWin.close();
  } catch (err) {
    if (printWin && !printWin.closed) printWin.close();
    throw err;
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const safeName = (chart.name ?? "Dossier")
    .replace(/[^a-zA-Z0-9 ]/g, "").trim().replace(/\s+/g, "-") || "Dossier";
  const filename = `AstroLife-${packageId}-${safeName}.pdf`;

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIOS) {
    const newTab = window.open(url, "_blank");
    if (!newTab) {
      window.location.href = url;
    }
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function openPackageDossierPrintView(params: {
  reportId: string;
  reportTitle: string;
  chart?: ChartData | null;
  birth?: Record<string, unknown>;
  customer?: Record<string, unknown>;
  orderId?: string;
  paymentId?: string;
  signature?: string;
  gender?: string;
  isSample?: boolean;
}): Promise<void> {
  const printWin = window.open("", "_blank");
  if (printWin) {
    printWin.document.write(
      `<!doctype html><html><body style="background:#0c0b09;color:#e5c985;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><div style="text-align:center;"><div style="font-size:20px;margin-bottom:8px;">✦ Preparing Your 24-Page Luxury Dossier...</div><div style="font-size:13px;color:#b8b0a0;">Rendering A4 Vedic pages and Sanskrit typography</div></div></body></html>`
    );
  }

  try {
    const response = await fetch("/api/reports/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId: params.reportId,
        reportTitle: params.reportTitle,
        chart: params.chart || undefined,
        birth: params.birth,
        gender: params.gender,
        customer: params.customer || { name: params.chart?.name || "Sacred Seeker" },
        orderId: params.orderId,
        paymentId: params.paymentId,
        signature: params.signature,
        isSample: Boolean(params.isSample),
        format: "html",
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    if (printWin) {
      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
    } else {
      const htmlBlob = new Blob([html], { type: "text/html;charset=utf-8" });
      const htmlUrl = URL.createObjectURL(htmlBlob);
      window.open(htmlUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(htmlUrl), 60_000);
    }
  } catch (err) {
    if (printWin) printWin.close();
    throw err;
  }
}

export async function previewPackageDossierPDF(
  chart: ChartData,
  packageId: string,
  packageTitle: string,
  extraOptions?: { gender?: string }
): Promise<void> {
  const previewTab = window.open("about:blank", "_blank");
  if (!previewTab) {
    alert("Popup blocked by browser. Please allow popups to view the PDF sample.");
    return;
  }

  let response: Response;
  try {
    const resolvedGender =
      extraOptions?.gender ?? (chart as ChartData & { gender?: string })?.gender;
    response = await fetch("/api/reports/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId: packageId,
        reportTitle: packageTitle,
        chart,
        gender: resolvedGender,
        customer: { name: chart.name || "Sacred Seeker", ...(resolvedGender ? { gender: resolvedGender } : {}) },
        isSample: true,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { error?: string };
      throw new Error(error.error || "PDF sample generation failed");
    }

    const pdfUrl = URL.createObjectURL(await response.blob());
    previewTab.location.replace(pdfUrl);
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
  } catch (err) {
    previewTab.close();
    console.error("Package PDF sample error:", err);
    alert("Could not generate the PDF sample. Please try again.");
  }
}
