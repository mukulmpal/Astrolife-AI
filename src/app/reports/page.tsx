"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import RazorpayCheckoutButton from "@/components/RazorpayCheckoutButton";
import { useUserChart } from "@/lib/user-chart";
import { calculateChart, type ChartData } from "@/lib/astro-engine/calculations";
import { calculateDivisional } from "@/lib/astro-engine/divisional";
import { getActiveDashaState, getPlanetLon } from "@/lib/report/dossier-shared-helpers";
import { savePurchasedReport, triggerDossierDownload } from "@/lib/user-reports";
import { openPackageDossierPrintView } from "@/lib/report-package-client";
import { listSavedCharts, loadSavedChart, type SavedChartSummary } from "@/lib/user-chart";

interface ReportItem {
  id: string;
  title: string;
  tagline: string;
  price: string;
  originalPrice?: string;
  discountBadge?: string;
  paise: number;
  vargas: string[];
  badge?: string;
  badgeColor?: string;
  popular?: boolean;
  sections: string[];
  description: string;
  deliveryTime: string;
  temporarilyUnavailable?: string;
}

const HOUSE_COORDS: Record<number, [number, number]> = {
  1: [180, 110], 2: [100, 55], 3: [55, 100], 4: [110, 180],
  5: [55, 260], 6: [100, 305], 7: [180, 250], 8: [260, 305],
  9: [305, 260], 10: [250, 180], 11: [305, 100], 12: [260, 55],
};

function KundliDiamondSvg({
  chart,
  isD9 = false,
  size = 280,
}: {
  chart?: ChartData | null;
  isD9?: boolean;
  size?: number;
}) {
  const houseContents: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) houseContents[h] = [];
  houseContents[1].push("As");

  const lagnaIndex = chart?.lagnaNum || 0;
  const d9Chart =
    isD9 && chart?.planets
      ? calculateDivisional(
          chart.planets as unknown as Parameters<typeof calculateDivisional>[0],
          lagnaIndex,
          chart.lagnaLon || lagnaIndex * 30 + 15
        ).find((c) => c.key === "D9")
      : undefined;
  const effectiveLagna = d9Chart ? d9Chart.lagnaNum : lagnaIndex;

  if (chart?.planets) {
    const PLANET_ABBR: Record<string, string> = {
      Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me",
      Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
    };
    if (d9Chart) {
      for (const dp of d9Chart.planets) {
        const abbr = PLANET_ABBR[dp.planet] || dp.planet.slice(0, 2);
        const h = dp.house >= 1 && dp.house <= 12 ? dp.house : 1;
        const isRetro = Boolean(chart.planets[dp.planet]?.retrograde);
        houseContents[h].push(abbr + (isRetro ? "(R)" : ""));
      }
      // Also place Rahu/Ketu if not included in PLS
      for (const node of ["Rahu", "Ketu"] as const) {
        if (!d9Chart.planets.some((dp) => dp.planet === node) && chart.planets[node]) {
          const p = chart.planets[node];
          const lon = ((p.lon % 360) + 360) % 360;
          const d9Sign = Math.floor((lon + 1e-9) / (360 / 108)) % 12;
          const h = ((d9Sign - effectiveLagna + 12) % 12) + 1;
          houseContents[h].push(PLANET_ABBR[node] + (p.retrograde ? "(R)" : ""));
        }
      }
    } else {
      for (const [name, p] of Object.entries(chart.planets)) {
        const abbr = PLANET_ABBR[name] || name.slice(0, 2);
        const h = p.house >= 1 && p.house <= 12 ? p.house : 1;
        houseContents[h].push(abbr + (p.retrograde ? "(R)" : ""));
      }
    }
  }

  return (
    <svg width={size} height={size} viewBox="0 0 360 360" className="mx-auto select-none drop-shadow-sm">
      <g stroke="#C9A961" strokeWidth="1.2" fill="none" opacity="0.85">
        <rect x="10" y="10" width="340" height="340" rx="4" />
        <polygon points="180,10 350,180 180,350 10,180" />
        <line x1="10" y1="10" x2="350" y2="350" />
        <line x1="350" y1="10" x2="10" y2="350" />
      </g>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
        const [cx, cy] = HOUSE_COORDS[h];
        const signNum = ((effectiveLagna + (h - 1)) % 12) + 1;
        const items = houseContents[h] || [];
        return (
          <g key={h}>
            <text
              x={cx}
              y={cy - 12}
              textAnchor="middle"
              className="font-mono text-[10px] font-bold fill-[#8C6508]"
            >
              {signNum}
            </text>
            {items.map((item, idx) => {
              const offsetY = (idx - (items.length - 1) / 2) * 11;
              return (
                <text
                  key={idx}
                  x={cx}
                  y={cy + 6 + offsetY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="font-sans text-[9px] font-bold fill-[#C9A961]"
                >
                  {item}
                </text>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export default function ReportsStorePage() {
  const { chart, birth, hasUserChart } = useUserChart();
  const [activeTab, setActiveTab] = useState<"master" | "single" | "sovereign">("master");
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [sampleLoadingId, setSampleLoadingId] = useState<string | null>(null);
  const [previewModalReport, setPreviewModalReport] = useState<ReportItem | null>(null);
  const [previewPageIndex, setPreviewPageIndex] = useState<number>(0);
  const [savedCharts, setSavedCharts] = useState<SavedChartSummary[]>([]);
  const [selectedSavedChartId, setSelectedSavedChartId] = useState("current");
  const [selectedSavedChart, setSelectedSavedChart] = useState<ChartData | null>(null);
  const [loadingSavedChart, setLoadingSavedChart] = useState(false);
  const [savedChartError, setSavedChartError] = useState<string | null>(null);

  // Customer & Birth data details for certified calculation and report delivery
  const [customerName, setCustomerName] = useState<string>(() => birth.name || "");
  const [customerDob, setCustomerDob] = useState<string>(() => birth.dob || "");
  const [customerTob, setCustomerTob] = useState<string>(() => birth.tob || "");
  const [customerCity, setCustomerCity] = useState<string>(() => birth.city || "");
  const [customerGender, setCustomerGender] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [formValidationError, setFormValidationError] = useState<string | null>(null);
  const [emailSending, setEmailSending] = useState<boolean>(false);
  const [emailSentStatus, setEmailSentStatus] = useState<string | null>(null);
  const [modalInputEmail, setModalInputEmail] = useState<string>("");

  const effectiveGender =
    customerGender ||
    (chart as (ChartData & { gender?: string }) | null)?.gender ||
    (birth as ({ gender?: string } | null))?.gender ||
    "";

  const [purchasedReport, setPurchasedReport] = useState<{
    id: string;
    title: string;
    price: string;
    order_id: string;
    payment_id: string;
    signature?: string;
  } | null>(null);

  const deliveryFormRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void listSavedCharts().then((items) => {
      if (active) setSavedCharts(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasUserChart || selectedSavedChart) return;
    Promise.resolve().then(() => {
      setCustomerName(birth.name || chart.name || "");
      setCustomerDob(birth.dob || chart.dob || "");
      setCustomerTob(birth.tob || chart.tob || "");
      setCustomerCity(birth.city || chart.city || "");
    });
  }, [hasUserChart, chart, birth, selectedSavedChart]);

  const handleSavedChartChange = async (chartId: string) => {
    setSelectedSavedChartId(chartId);
    setSavedChartError(null);
    if (chartId === "current") {
      setSelectedSavedChart(null);
      if (hasUserChart) {
        setCustomerName(birth.name || chart.name || "");
        setCustomerDob(birth.dob || chart.dob || "");
        setCustomerTob(birth.tob || chart.tob || "");
        setCustomerCity(birth.city || chart.city || "");
      }
      return;
    }

    setLoadingSavedChart(true);
    const savedChart = await loadSavedChart(chartId);
    setLoadingSavedChart(false);
    if (!savedChart) {
      setSavedChartError("Could not load that saved chart. Please try again.");
      return;
    }
    setSelectedSavedChart(savedChart);
    setCustomerName(savedChart.name);
    setCustomerDob(savedChart.dob);
    setCustomerTob(savedChart.tob);
    setCustomerCity(savedChart.city);
  };

  // Real-time calculated natal chart using Moshier Analytical Ephemeris algorithm
  const activeNatalChart = React.useMemo(() => {
    const chosenChart = selectedSavedChart || (hasUserChart ? chart : null);
    if (!chosenChart) return null;
    let baseChart: ChartData | null = chosenChart;
    if (customerDob && customerCity) {
      try {
        baseChart = calculateChart(
          customerName || "Sacred Seeker",
          customerDob,
          customerTob || "12:00",
          customerCity,
          customerCity === chosenChart.city ? chosenChart.lat : undefined,
          customerCity === chosenChart.city ? chosenChart.lon : undefined,
          customerCity === chosenChart.city ? chosenChart.tz : undefined
        );
      } catch {
        baseChart = chosenChart;
      }
    }
    if (!baseChart) return baseChart;
    const resolvedGender =
      effectiveGender ||
      (baseChart as ChartData & { gender?: string }).gender ||
      (chosenChart as ChartData & { gender?: string }).gender;
    return resolvedGender
      ? ({ ...baseChart, gender: resolvedGender } as ChartData & { gender?: string })
      : baseChart;
  }, [customerName, customerDob, customerTob, customerCity, effectiveGender, hasUserChart, chart, selectedSavedChart]);

  const previewMeta = React.useMemo(() => {
    const activeDasha = activeNatalChart ? getActiveDashaState(activeNatalChart).activeDasha : "—";
    const tzVal = typeof activeNatalChart?.tz === "number" && Number.isFinite(activeNatalChart.tz) ? activeNatalChart.tz : 5.5;
    const tzLabel = Math.abs(tzVal - 5.5) < 0.01 ? "IST" : `UTC${tzVal >= 0 ? "+" : ""}${tzVal}`;
    const sunP = activeNatalChart?.planets?.["Sun"];
    const moonP = activeNatalChart?.planets?.["Moon"];
    let tithi = "—";
    let vara = "—";
    let yoga = "—";
    if (sunP && moonP) {
      const sunLon = getPlanetLon(sunP);
      const moonLon = getPlanetLon(moonP);
      const diff = ((moonLon - sunLon) % 360 + 360) % 360;
      const tIdx = Math.floor(diff / 12);
      const tNames = [
        "Pratipada", "Dvitiya", "Tritiya", "Chaturthi", "Panchami",
        "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami",
        "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima / Amavasya",
      ];
      tithi = `${tIdx < 15 ? "Shukla" : "Krishna"} ${tNames[tIdx % 15]}`;
      const yIdx = Math.floor((((sunLon + moonLon) % 360 + 360) % 360) / (360 / 27));
      const yNames = [
        "Vishkumbha", "Preeti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma",
        "Dhriti", "Shoola", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana",
        "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha",
        "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti",
      ];
      yoga = yNames[yIdx] || "Siddha";
    }
    const dobStr = customerDob || activeNatalChart?.dob;
    if (dobStr) {
      const dt = new Date(`${dobStr}T12:00:00Z`);
      if (Number.isFinite(dt.getTime())) {
        vara = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dt.getUTCDay()];
      }
    }
    return { activeDasha, tzLabel, tithi, vara, yoga };
  }, [activeNatalChart, customerDob]);

  const requireCustomerContact = (): boolean => {
    setFormValidationError(null);

    const highlightField = (id: string, message: string) => {
      setFormValidationError(message);
      deliveryFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      const el = document.getElementById(id);
      if (el) {
        el.focus();
        el.classList.add("ring-2", "ring-[#e11d48]");
        setTimeout(() => el.classList.remove("ring-2", "ring-[#e11d48]"), 3000);
      }
    };

    if (!customerName || customerName.trim().length < 2) {
      highlightField("seeker-name-input", "Please provide your Full Name for astrological certification.");
      return false;
    }
    if (!customerDob || !/^\d{4}-\d{2}-\d{2}$/.test(customerDob)) {
      highlightField("seeker-dob-input", "Please select your Date of Birth (YYYY-MM-DD).");
      return false;
    }
    if (!customerTob) {
      highlightField("seeker-tob-input", "Please provide your approximate Time of Birth.");
      return false;
    }
    if (!customerCity || customerCity.trim().length < 2) {
      highlightField("seeker-city-input", "Please provide your Birth City for latitude/longitude lookup.");
      return false;
    }
    if (!customerEmail || !customerEmail.includes("@") || !customerEmail.includes(".")) {
      highlightField("seeker-email-input", "Please provide a valid Email Address for PDF dossier dispatch.");
      return false;
    }
    return true;
  };

  const handleSendEmailDossier = async (
    emailToUse: string,
    reportToUse: { id: string; title: string; price: string; order_id: string; payment_id: string; signature?: string }
  ) => {
    if (!emailToUse || !emailToUse.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }
    try {
      setEmailSending(true);
      setEmailSentStatus(null);
      const resolvedGender =
        effectiveGender ||
        (activeNatalChart as (ChartData & { gender?: string }) | null)?.gender ||
        undefined;
      const res = await fetch("/api/reports/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailToUse,
          seekerName: customerName || activeNatalChart?.name || "Sacred Seeker",
          reportId: reportToUse.id,
          reportTitle: reportToUse.title,
          price: reportToUse.price,
          orderId: reportToUse.order_id,
          paymentId: reportToUse.payment_id,
          signature: reportToUse.signature,
          gender: resolvedGender,
          chart: activeNatalChart,
          birth: {
            name: customerName,
            dob: customerDob,
            tob: customerTob,
            city: customerCity,
            ...(resolvedGender ? { gender: resolvedGender } : {}),
          },
          customer: {
            name: customerName || activeNatalChart?.name || "Sacred Seeker",
            email: emailToUse,
            ...(resolvedGender ? { gender: resolvedGender } : {}),
          },
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setEmailSentStatus(`✅ Dispatched to ${emailToUse}`);
      } else {
        setEmailSentStatus("⚠️ Email queued. Download PDF below.");
      }
    } catch (err) {
      console.error("Email send failed:", err);
      setEmailSentStatus("⚠️ Could not send email. Download PDF below.");
    } finally {
      setEmailSending(false);
    }
  };

  const handlePurchaseSuccess = (
    report: { id: string; title: string; price: string },
    data: { order_id: string; payment_id: string; signature?: string }
  ) => {
    const purchaseInfo = {
      id: report.id,
      title: report.title,
      price: report.price,
      order_id: data.order_id,
      payment_id: data.payment_id,
      signature: data.signature,
    };
    setPurchasedReport(purchaseInfo);
    setModalInputEmail(customerEmail || "");
    setEmailSentStatus(null);
    void savePurchasedReport({
      reportId: report.id,
      title: report.title,
      price: report.price,
      orderId: data.order_id,
      paymentId: data.payment_id,
      signature: data.signature,
      seekerName: customerName || activeNatalChart?.name || "Sacred Seeker",
      chartSnapshot: activeNatalChart || undefined,
    });

    if (customerEmail && customerEmail.includes("@")) {
      void handleSendEmailDossier(customerEmail, purchaseInfo);
    }
  };

  const handlePreviewSample = async (report: ReportItem) => {
    try {
      setSampleLoadingId(report.id);
      await triggerDossierDownload(
        { id: report.id, title: `SAMPLE - ${report.title}` },
        activeNatalChart,
        customerName || activeNatalChart?.name || "Sample Seeker"
      );
    } catch (err) {
      console.error("Preview sample error:", err);
      alert("Could not load sample preview. Please try again.");
    } finally {
      setSampleLoadingId(null);
    }
  };

  const handleOpenHtmlPrintPreview = async (
    report: { id: string; title: string; order_id?: string; payment_id?: string; signature?: string },
    isSample = false
  ) => {
    try {
      setDownloading(true);
      const resolvedGender =
        effectiveGender ||
        (activeNatalChart as (ChartData & { gender?: string }) | null)?.gender ||
        undefined;
      await openPackageDossierPrintView({
        reportId: report.id,
        reportTitle: report.title,
        chart: activeNatalChart,
        gender: resolvedGender,
        birth: {
          name: customerName || activeNatalChart?.name || "Sacred Seeker",
          dob: customerDob || activeNatalChart?.dob || "2000-01-01",
          tob: customerTob || activeNatalChart?.tob || "12:00",
          city: customerCity || activeNatalChart?.city || "New Delhi",
          ...(resolvedGender ? { gender: resolvedGender } : {}),
        },
        customer: {
          name: customerName || activeNatalChart?.name || "Sacred Seeker",
          email: customerEmail,
          phone: customerPhone,
          ...(resolvedGender ? { gender: resolvedGender } : {}),
        },
        orderId: report.order_id,
        paymentId: report.payment_id,
        signature: report.signature,
        isSample,
      });
    } catch (err) {
      console.error("HTML Print Preview error:", err);
      alert("Could not open 24-page print preview. Please allow popups and try again.");
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadDossier = async (report: { id: string; title: string; order_id: string; payment_id: string; signature?: string }) => {
    try {
      setDownloading(true);
      const resolvedGender =
        effectiveGender ||
        (activeNatalChart as (ChartData & { gender?: string }) | null)?.gender ||
        undefined;
      const res = await fetch("/api/reports/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: report.id,
          reportTitle: report.title,
          chart: activeNatalChart,
          gender: resolvedGender,
          birth: {
            name: customerName || activeNatalChart?.name || "Sacred Seeker",
            dob: customerDob || activeNatalChart?.dob || "2000-01-01",
            tob: customerTob || activeNatalChart?.tob || "12:00",
            city: customerCity || activeNatalChart?.city || "New Delhi",
            ...(resolvedGender ? { gender: resolvedGender } : {}),
          },
          customer: {
            name: customerName || activeNatalChart?.name || "Sacred Seeker",
            email: customerEmail,
            phone: customerPhone,
            ...(resolvedGender ? { gender: resolvedGender } : {}),
          },
          orderId: report.order_id,
          paymentId: report.payment_id,
          signature: report.signature,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate PDF");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeTitle = report.title.replace(/[^a-zA-Z0-9]/g, "-").replace(/-+/g, "-");
      a.download = `AstroLife-${safeTitle}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF download error:", err);
      alert("Error downloading dossier. Please try again or contact support.");
    } finally {
      setDownloading(false);
    }
  };

  // 1. Eight High-Converting Modular Packages (4-in-1 deep engines each, personalized dossier)
  const packageReports: ReportItem[] = [
    {
      id: "pkg_union_family",
      title: "💍 Sacred Union & Family Destiny Pack",
      tagline: "4-in-1 Suite: Kundali Milan, Vivah Timing, Family Karma & Mangal Dosha.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["Kundali Milan", "D-9 Navamsha", "Family Karma", "Mangal Dosha"],
      badge: "🔥 Top Marital Pack",
      badgeColor: "bg-[#e11d48] text-white",
      popular: true,
      deliveryTime: "60 Seconds Delivery",
      description:
        "Complete personalized relationship and lineage suite. Evaluates 36-guna Ashtakoota matching, partner characteristics, ancestral karmic baggage, and exact 12-month marriage timing windows.",
      sections: [
        "Ashtakoota 36-Guna Milan & Nadi/Bhakoot Exception Scanner",
        "D-9 Navamsha Life Partner Personality & In-law Dynamics",
        "Family Karma Synastry: Multi-Generational Planetary Imprints",
        "Mangal Dosha In-depth Mitigation & Vivah Timing Scanner",
        "Classical Marital Remedies, Shubh Muhurat & Relationship Harmonizers",
      ],
    },
    {
      id: "pkg_bio_remedies",
      title: "🛡️ Bio-Vedic Protection & Sacred Remedy Vault",
      tagline: "4-in-1 Vault: Advance Gemstone, Astro Dot Therapy, Astro-Tattoo & Lal Kitab.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["Gemstones & Rudraksha", "Dot Therapy & Thread", "Astro-Tattoo", "Lal Kitab"],
      badge: "⚡ Energy Shield",
      badgeColor: "bg-[#16a34a] text-white",
      popular: true,
      deliveryTime: "60 Seconds Delivery",
      description:
        "Complete personalized physical and esoteric bio-energy defense. Combines planetary acupressure dot points, sacred protective thread timings, talismanic tattoo geometry, and zero-cost Lal Kitab upay.",
      sections: [
        "Advance Natural Gemstone & Ek-Mukhi to 14-Mukhi Rudraksha Prescription",
        "Astro Dot Therapy: Planetary Acupressure Points on Palm & Body",
        "Sacred Protective Thread (Mauli) Tying Timings & Consecration Mantras",
        "Astro-Tattoo Sacred Geometry: Planetary Symbols & Skin Placement Rules",
        "Classical Lal Kitab Rin (Pitra/Matra/Rahu) Instant Neutralization Upay",
      ],
    },
    {
      id: "hindi_3p_complete",
      title: "📜 संपूर्ण कुंडली, गोचर एवं उपाय (3-Page Hindi Dossier)",
      tagline: "D1/D9/D10, Navtara Chakra, Career vs Business, 2-Year Gochar & Bhagya Remedies.",
      price: "₹199",
      originalPrice: "₹599",
      discountBadge: "67% OFF",
      paise: 19900,
      vargas: ["D1/D9/D10", "Navtara Chakra", "2-Year Gochar", "Bhagya & Remedies"],
      badge: "📜 Hindi 3-Page",
      badgeColor: "bg-[#8B4513] text-white",
      popular: true,
      deliveryTime: "30 Seconds Delivery",
      description:
        "Crisp 3-page Hindi comprehensive Kundli, Transit & Remedial Dossier featuring D1/D9/D10 placements, 9-planet Navtara Chakra, Job vs Solo vs Business suitability, 9th-House Bhagya rules, 2-year Gochar & Lal Kitab remedies.",
      sections: [
        "D1 Lagna, D9 Navamsha & D10 Dasamsha Planetary Table",
        "Job vs Solo Consulting vs Business Suitability & SAV",
        "9th-House Bhagya Ritual Deficit & Lineage Guidance",
        "Vimshottari Dasha & 2026–2028 Gochar Transit Table",
        "Complete 9-Planet Navtara Chakra & Lal Kitab Action Plan",
      ],
    },
    {
      id: "pkg_wealth_yogas",
      title: "👑 Raja Yoga & Wealth Acceleration Suite",
      tagline: "4-in-1 Suite: 300+ Classical Yogas, KP Sub-Lord, Numerology & Transit Purchase.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["300+ Yogas", "KP Sub-Lord", "Vedic Numerology", "Transit Purchase"],
      badge: "💰 High Net-Worth",
      badgeColor: "bg-[#c8a030] text-[#FAF7F2]",
      popular: true,
      deliveryTime: "60 Seconds Delivery",
      description:
        "Comprehensive personalized commercial and career accelerator. Scans 300+ classical yogas for dormant wealth, locks KP job promotion sub-lords, tunes name spelling vibrations, and pinpoints asset purchase dates.",
      sections: [
        "300+ Classical Planetary Yogas (Raja, Dhana, Gajakesari & Vipreet Yogas)",
        "KP Sub-Lord Precision Career Timing & 10th House Sub-Ruler",
        "Vedic & Chaldean Numerology Name Correction & Phone Resonance",
        "Transit Purchase Timing: Shubh Muhurat for Cars, Property & Gold",
        "Quarter-by-Quarter Financial Growth & Auspicious Expansion Windows",
      ],
    },
    {
      id: "pkg_space_destiny",
      title: "🏡 Space Energy, Palmistry & Destiny Calibration",
      tagline: "4-in-1 Suite: Astro-Vastu Radar, Samudrika Palmistry, BTR & 1-Year Transit Forecast.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["16-Zone Vastu", "Samudrika Shastra", "BTR System", "1-Year Gochar"],
      badge: "🔬 High Diagnostic",
      badgeColor: "bg-[#0284c7] text-white",
      deliveryTime: "60 Seconds Delivery",
      description:
        "Deep personalized diagnostic master suite. Maps your chart to home's 16 Vastu zones, scans physical hand lines via classical Samudrika shastra, rectifies uncertain birth minutes, and provides a 12-month Gochar roadmap.",
      sections: [
        "Astro-Vastu Directional Radar: 16-Zone Birth Planet Home Mapping",
        "Samudrika Shastra Palm Mounts & Vital Line Synchronicity",
        "Mathematical Birth Time Rectification (BTR) Exact Minute Calculation",
        "1-Year Rolling Transit & Shani Sade Sati Month-by-Month Forecast",
        "Non-Destructive Space Harmonization & Spatial Energy Balancing",
      ],
    },
    {
      id: "pkg_stock_trading",
      title: "📈 Stock Market, Trading & Speculation Pack",
      tagline: "4-in-1 Suite: Sarvatobhadra Hit Radar, Ashtakavarga 337-Bindus, 5th/11th House Speculation & Transit Timing.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["Sarvatobhadra", "Ashtakavarga", "5th/11th Speculation", "Intraday Muhurat"],
      badge: "📊 Trader Speculation",
      badgeColor: "bg-[#059669] text-white",
      deliveryTime: "60 Seconds Delivery",
      description:
        "Specialized personalized financial astrology suite for equity, crypto, F&O and commodity traders. Combines 28-nakshatra Sarvatobhadra vedha hit lines, Ashtakavarga bindu strength, and volatile planetary aspects.",
      sections: [
        "Sarvatobhadra Chakra 28-Nakshatra Vedha (Cross-Ray) Hit Detection",
        "5th House (Speculative Gain) & 11th House (Profit Inflow) Planetary Strength",
        "Ashtakavarga 337-Bindus House Heatmap for Bullish vs Bearish Market Cycles",
        "Rahu & Mercury Aspect Windows: Avoiding Greed Traps & Market Crashes",
        "Personal Lucky Trading Hours, Days & Wealth Consecration Mantras",
      ],
    },
    {
      id: "pkg_jaimini_soul",
      title: "🧘 Jaimini Soul Blueprint & Karmic Mission",
      tagline: "4-in-1 Suite: Atmakaraka Soul Purpose, Karakamsa Lagna, Chara Dasha & Arudha Lagna.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["Atmakaraka", "Karakamsa", "Chara Dasha", "Arudha Lagna"],
      badge: "👁️ Soul Awakening",
      badgeColor: "bg-[#7c3aed] text-white",
      deliveryTime: "60 Seconds Delivery",
      description:
        "Exhaustive personalized Jaimini Sutras dossier revealing your soul's deepest mission (Atmakaraka), spiritual liberation path (Karakamsa), external societal illusion/reputation (Arudha Lagna), and sign-based Chara dasha timing.",
      sections: [
        "Atmakaraka (King of Soul) & Amatyakaraka (Career Guide) Secret Matrix",
        "Karakamsa Lagna in Navamsha: Ishta Devata & Spiritual Liberation Blueprint",
        "Arudha Lagna (AL) & Rajya Arudha (A10): Social Image vs True Wealth",
        "Jaimini Chara Dasha: Rashi-Based Karmic Phase Timelines",
        "Remedies for Releasing Karmic Blockages & Soul Evolution Upay",
      ],
    },
    {
      id: "pkg_ayurvedic_medical",
      title: "⚕️ Ayurvedic Medical & Psychological Vitality Shield",
      tagline: "4-in-1 Suite: Medical Astrology, Tridosha Balance, Cognitive Stress & Astro-Sound Hz.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["Medical Kundli", "Tridosha Balance", "Cognitive Health", "Planetary Hz"],
      badge: "🌿 Vitality & Longevity",
      badgeColor: "bg-[#0284c7] text-white",
      deliveryTime: "60 Seconds Delivery",
      description:
        "Comprehensive personalized preventive bio-astrological health audit. Maps planetary afflictions to bodily organ vulnerabilities, Vata-Pitta-Kapha tridosha imbalances, Moon-Mercury cognitive stress, and restorative planetary frequencies.",
      sections: [
        "6th, 8th & 12th House Medical Vulnerability & Organ Weakness Audit",
        "Ayurvedic Tridosha (Vata / Pitta / Kapha) Natal Constitution Analysis",
        "Moon-Mercury-Rahu Cognitive Stress & Sleep Disorder Indicators",
        "Planetary Gemstone & Herbal Decoctions for Bio-Field Balancing",
        "Custom Solfeggio Planetary Hz Audio Therapy for Cellular Healing",
      ],
    },
    {
      id: "pkg_muhurat_panchang",
      title: "⚡ Golden Muhurat & Auspicious Decision Suite",
      tagline: "4-in-1 Suite: Instant Prashna, Choghadiya & Hora Radar, Transit Purchase & Tithi Audit.",
      price: "₹499",
      originalPrice: "₹1,499",
      discountBadge: "67% OFF",
      paise: 49900,
      vargas: ["Prashna Shastra", "Choghadiya", "Hora Radar", "Muhurat Engine"],
      badge: "⏱️ Perfect Timing",
      badgeColor: "bg-[#d97706] text-white",
      deliveryTime: "60 Seconds Delivery",
      description:
        "Essential personalized strategic timing handbook. Equips you with instant horary answers, 24/7 planetary Hora and Choghadiya windows, Rahu Kaal mitigation, and personalized high-yield decision dates.",
      sections: [
        "Instant Prashna Kundli: Binary Yes/No Analysis for Immediate Dilemmas",
        "24-Hour Planetary Hora & Choghadiya Real-Time Energy Windows",
        "Shubh Muhurat for Contracts, Legal Filing & Business Inaugurations",
        "Abhijit Muhurat & Rahu Kaal / Gulika Kaal Danger Timetable",
        "Custom Tithi & Nakshatra Synchronization for Unstoppable Success",
      ],
    },
  ];

  // 2. Specialized Single-Engine Tools (Unbundled à la carte tools)
  const singleEngineReports: ReportItem[] = [
    {
      id: "destiny_curve_flagship",
      title: "📈 Destiny Curve: 90-Year Life Master Dossier",
      tagline: "Vimshottari Dasha life score curve (Age 0-90), Navtara 9-Chakra, Peak windows & 6 life areas.",
      price: "₹999",
      originalPrice: "₹3,499",
      discountBadge: "71% OFF",
      paise: 99900,
      vargas: ["Vimshottari Dasha", "Navtara Chakra", "0-90 Life Arc", "Antardasha Radar", "6 Life Pillars"],
      badge: "👑 Most Popular Flagship • PDF",
      badgeColor: "bg-gradient-to-r from-[#c8a030] to-[#b45309] text-white shadow-sm",
      popular: true,
      deliveryTime: "60 Seconds Delivery",
      description:
        "Our crowning predictive masterwork. Maps your lifetime energetic trajectory across 90 years with year-by-year 0-100% scores. Combines full Vimshottari Mahadasha & Antardasha cycles with ancient Navtara (9 Tara) intelligence to identify exactly which planets act as Sampat (Wealth) vs Vipat/Vadha (Danger), pinpointing your golden peak windows, current drivers, and a 5-year milestone forecast across Career, Wealth, Health, Love, Mind & Dharma.",
      sections: [
        "Age 0 to 90 Complete Visual Life Curve & Percentage Trajectory",
        "Vimshottari Mahadasha & Antardasha Complete Lifecycle Audit",
        "Navtara 9-Chakra Classification: Sampat, Kshema, Sadhaka vs Vipat, Pratyari & Vadha",
        "Golden Peak Mahadasha & Antardasha Periods Identification",
        "Karmic Challenge Windows & Strategic Mitigation Protocol",
        "Current Planetary Driver Breakdown (Support, Caution, Transformation)",
        "Next 5-Year Yearly Milestone Roadmap (Score Trends & Action Plan)",
        "6 Fundamental Life Areas Scoring: Career, Wealth, Health, Marriage, Mind & Dharma",
      ],
    },
    {
      id: "navtara_dasha_single",
      title: "🌟 Navtara Chakra & Dasha Transit Audit",
      tagline: "9 Taras (Janma to Parama Mitra), 27th Support Star Shield & active dasha friction.",
      price: "₹89",
      paise: 8900,
      vargas: ["Navtara 9-Taras", "Vimshottari Dasha", "Nakshatra Lords", "Support Star"],
      badge: "🛡️ Star Shield",
      badgeColor: "bg-[#0f766e] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Pinpoints the exact energetic nature of every transit and dasha planet counted from your Moon Nakshatra. Reveals your Sampat (wealth), Kshema (wellbeing), and Sadhaka (success) stars versus hazardous Vipat, Pratyari, and Vadha stars.",
      sections: [
        "Janma Nakshatra Base Coordinate & 27 Nakshatras 3-Cycle Mapping",
        "Navtara 9-Tara Breakdown: Janma, Sampat, Vipat, Kshema, Pratyari, Sadhaka, Vadha, Mitra, Parama Mitra",
        "Active Mahadasha & Antardasha Planet Tara Status & Friction Score",
        "27th Support Star Shield (Preceding Nakshatra Sacred Anchor)",
        "Safe vs Dangerous Donation (Daan) Protocols Based on Tara Placement",
      ],
    },
    {
      id: "kundali_milan_single",
      title: "💍 Kundali Milan & 36-Guna Compatibility",
      tagline: "Ashtakoota 36-guna calculation, Manglik dosha & Navamsha synastry.",
      price: "₹99",
      paise: 9900,
      vargas: ["36-Guna", "D-9 Navamsha", "Manglik Check"],
      badge: "💑 Partner Sync",
      badgeColor: "bg-[#e11d48] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Precise matrimonial compatibility analysis between two birth charts. Analyzes Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, and Nadi.",
      sections: [
        "Ashtakoota 36-Points Breakdown with Critical Nadi Analysis",
        "Manglik Dosha Severity Check & Mutual Cancellation Factors",
        "D-9 Navamsha Dual-Chart Emotional Compatibility Score",
        "Dasha Period Overlap: Longevity & Financial Prosperity Together",
        "Classical Marital Harmony Remedies for Dosha Mitigation",
      ],
    },
    {
      id: "family_karma_single",
      title: "🌳 Family Karma & Lineage Synastry",
      tagline: "Ancestral karmic imprints, Pitra dosha & multi-generational chart sync.",
      price: "₹99",
      paise: 9900,
      vargas: ["Lineage Karma", "Pitra Dosha", "Family Synastry"],
      badge: "🧬 Ancestral",
      badgeColor: "bg-[#7c3aed] text-white",
      deliveryTime: "45 Seconds Delivery",
      description:
        "Decodes unresolved ancestral karma passed through DNA and planetary placements. Pinpoints Pitra dosha and generational patterns of financial or emotional blockage.",
      sections: [
        "9th House & Sun/Saturn Ancestral Lineage Audit",
        "Pitra Dosha Identification & Degree of Karmic Entanglement",
        "Parent-Child Astrological Synastry & Conflict Resolvers",
        "Karmic Debts Carried from Paternal & Maternal Ancestors",
        "Classical Vedic Tarpana & Daily Lineage Healing Rituals",
      ],
    },
    {
      id: "classical_yogas_single",
      title: "✨ 300+ Classical Yogas & Awakening Timing",
      tagline: "Scans your chart for Raja, Dhana, Gajakesari & Vipreet Yogas.",
      price: "₹89",
      paise: 8900,
      vargas: ["300+ Yogas", "Raja Yoga", "Dhana Yoga"],
      badge: "👑 Royal Yogas",
      badgeColor: "bg-[#c8a030] text-[#FAF7F2]",
      deliveryTime: "45 Seconds Delivery",
      description:
        "Comprehensive inventory of over 300 classical Parashari and Jaimini yogas present in your horoscope, with exact Dasha periods when each yoga will activate.",
      sections: [
        "Major Raja Yogas & Power/Authority Activation Dates",
        "Dhana Yogas & Sudden Wealth Accumulation Windows",
        "Vipreet Raja Yogas: Victory Emerging from Adversity",
        "Dormant vs Active Yogas: Factors Hindering Fruition",
        "Actionable Gemstones & Mantras to Awaken Benefic Yogas",
      ],
    },
    {
      id: "gemstone_rudraksha_single",
      title: "💎 Advance Gemstone & Rudraksha Prescription",
      tagline: "Custom carat weight, ideal metal, finger & lab energization rituals.",
      price: "₹79",
      paise: 7900,
      vargas: ["Gemstones", "Rudraksha 1-14 Mukhi", "Prana Pratishtha"],
      badge: "🔮 Precision Talisman",
      badgeColor: "bg-[#059669] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Never wear the wrong stone. Calculates your Anukul, Ishta, and Bhagya stones based on sub-lords. Prescribes exact Mukhi Rudraksha and sacred consecration timings.",
      sections: [
        "Primary Life Stone (Lagnesh) & Wealth Stone (Bhagyesh) Analysis",
        "Maraka & Badhaka Stones to Strictly Avoid (Danger Precautions)",
        "Exact Carat, Metal (Gold/Silver/Panchdhatu) & Auspicious Finger",
        "Specific Mukhi Rudraksha (1 to 14 Mukhi) Natal Chart Resonance",
        "Step-by-Step Prana Pratishtha & Shubh Muhurat Wearing Ritual",
      ],
    },
    {
      id: "vastu_radar_single",
      title: "🧭 Astro-Vastu Directional Radar",
      tagline: "16 directional zones energy radar mapped to your personal Kundli.",
      price: "₹119",
      paise: 11900,
      vargas: ["16 Directions", "Vastu Compass", "Directional Radar"],
      badge: "🏡 Space Alignment",
      badgeColor: "bg-[#0284c7] text-white",
      deliveryTime: "45 Seconds Delivery",
      description:
        "Bridges physical architecture with personal astrology. Identifies which of the 16 compass zones in your home or workplace is suppressing your planetary fortunes.",
      sections: [
        "16 Vastu Zones Coordinate Mapping with Natal Planets",
        "North-East (Wisdom), South-West (Stability) & South-East (Cash) Audit",
        "Entrance & Master Bed Placement According to Moon Sign",
        "Anti-Element Detection (e.g. Fire in Water Zone) & Remedies",
        "Non-Invasive Remedial Cures: Copper Strips, Plants & Sacred Mirrors",
      ],
    },
    {
      id: "dot_therapy_thread_single",
      title: "🔴 Astro Dot Therapy & Sacred Thread Protocol",
      tagline: "Planetary acupressure micro-dots & protective thread (Mauli) timings.",
      price: "₹79",
      paise: 7900,
      vargas: ["Dot Therapy", "Astro-Acupressure", "Sacred Thread"],
      badge: "🌿 Bio-Energy",
      badgeColor: "bg-[#d97706] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Ancient esoteric bio-field therapy. Identifies precise color dot placement points on hands/feet to harmonize afflicted planets, plus consecrated protective thread rules.",
      sections: [
        "Afflicted Planet Micro-Dot Mapping on Palms (Red, Green, Yellow, Blue)",
        "Daily Astro-Acupressure Activation Points for Nervous Health",
        "Sacred Protective Thread (Mauli/Raksha Sutra) Consecration Protocol",
        "Ideal Day, Tithi & Nakshatra for Thread Tying & Replacement",
        "21-Day Bio-Field Reset & Aura Fortification Guidelines",
      ],
    },
    {
      id: "astro_tattoo_single",
      title: "🎨 Astro-Tattoo & Sacred Yantra Geometry",
      tagline: "Custom geometric yantras, planetary symbols & skin placement rules.",
      price: "₹79",
      paise: 7900,
      vargas: ["Sacred Geometry", "Yantra Tattoo", "Planetary Skin Zones"],
      badge: "✍️ Permanent Talisman",
      badgeColor: "bg-[#3c2880] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Tattoos permanently alter your bio-magnetic field. This guide determines your most benefic planetary yantras, symbols (Trishul, Lotus, Om, Chakra) and safe skin zones.",
      sections: [
        "Most Benefic Planetary Symbols & Yantra Geometric Blueprints",
        "Strictly Prohibited Body Locations & Dark Planetary Glyphs",
        "Recommended Body Zones: Forearm, Shoulder, Spine & Wrist Alignment",
        "Color Resonance: Black, Ochre, Gold vs Planetary Elements",
        "Consecration Meditation to Spiritually Activate the Tattoo",
      ],
    },
    {
      id: "numerology_single",
      title: "🔢 Vedic Numerology & Name Resonance",
      tagline: "Chaldean vibrations, mobile number compatibility & name spelling tuning.",
      price: "₹69",
      paise: 6900,
      vargas: ["Chaldean Numerology", "Name Vibration", "Mobile Resonance"],
      badge: "📱 Digital Luck",
      badgeColor: "bg-[#0891b2] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Harness the vibrational frequency of numbers. Calculates your Destiny, Psychic, and Soul Urge numbers, tunes your name spelling for success, and checks phone number luck.",
      sections: [
        "Psychic (Mulank) & Destiny (Bhagyank) Harmony Index",
        "Name Spelling Calculation: Optimizing Compound Numbers (e.g. 23, 37)",
        "Mobile Number & Bank Account Astrological Compatibility",
        "Lucky Vehicle Numbers, Colors & House Number Alignment",
        "Annual Numerological Personal Year Forecast (1 to 9 Cycle)",
      ],
    },
    {
      id: "palmistry_scan",
      title: "🖐️ Samudrika Shastra & Palm Scan",
      tagline: "Precision Shastric scan of Heart, Head & Life lines mapped to planetary mounts.",
      price: "₹99",
      paise: 9900,
      vargas: ["Samudrika Shastra", "Hand Mounts", "3 Major Lines"],
      badge: "🖐️ Palm Shastra",
      badgeColor: "bg-[#d97706] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Fuses Samudrika Shastra palmistry with Vedic planetary mounts. Analyzes palm mounts (Jupiter, Venus, Saturn) and palm lines to provide a lifetime character and destiny reading.",
      sections: [
        "Life Line Arc & Vitality Depth Measurement",
        "Head Line Slope & Analytical vs Creative Intelligence",
        "Heart Line Trajectory & Emotional Relationship Patterns",
        "Fate Line (Bhagya Rekha) Wealth Emergence Points",
        "Mount of Jupiter & Mount of Venus Strength Ratings",
      ],
    },
    {
      id: "btr_mathematical",
      title: "⏱️ Mathematical Birth Time Rectification (BTR)",
      tagline: "Exact minute calculation via Tattwa Shodhana & KP ruling planets.",
      price: "₹149",
      paise: 14900,
      vargas: ["BTR Engine", "KP Ruling", "Tattwa Shodhana"],
      badge: "🔬 High Precision",
      badgeColor: "bg-[#7c3aed] text-white",
      deliveryTime: "Instant Verification",
      description:
        "For seekers whose birth time is uncertain (e.g. 'between 4:15 PM and 4:45 PM'). Uses verified life milestones and planetary sub-lords to lock your exact astrological second.",
      sections: [
        "Pre-natal Epoch & Tattwa Shodhana Gender Verification",
        "KP Ruling Planets Alignment at Query Time",
        "Milestone Cross-Verification (Education, Marriage, Relocation)",
        "Final Corrected Lagna Degree & Navamsha Shift Analysis",
        "Official Corrected Vedic Chart Timestamp",
      ],
    },
    {
      id: "prashna_instant",
      title: "❓ Prashna Kundli (Instant Urgent Query)",
      tagline: "Horary chart calculated for the exact second of your pressing question.",
      price: "₹49",
      paise: 4900,
      vargas: ["Prashna Shastra", "Tajika", "Moon Hora"],
      badge: "⚡ Urgent Decision",
      badgeColor: "bg-[#e11d48] text-white",
      deliveryTime: "Instant 30s",
      description:
        "When an immediate decision is needed (Job offer acceptance, property deal, lost item, or recovery). Calculates the celestial sky for right now to deliver a direct Yes/No guidance.",
      sections: [
        "Prashna Lagna & Question Lord Alignment",
        "Ithsala & Mutthasila Planetary Combinations",
        "Direct Binary Probability Assessment (Yes / No / Delay)",
        "Immediate Action Timing Windows (Hours & Days)",
        "Protective Mantra for Favorable Outcome",
      ],
    },
    {
      id: "transit_purchase",
      title: "🚗 Transit Purchase Timing (Car, Home, Gold)",
      tagline: "Optimal Shubh Muhurat for high-value financial investments.",
      price: "₹79",
      paise: 7900,
      vargas: ["Gochar", "Muhurat", "Venus-Mars Axis"],
      badge: "💰 High ROI",
      badgeColor: "bg-[#16a34a] text-white",
      deliveryTime: "45 Seconds Delivery",
      description:
        "Prevents costly bad investments. Evaluates planetary transits over your 4th house (Vehicles/Property) and 2nd house (Gold/Wealth) to pinpoint your safest purchase dates.",
      sections: [
        "4th & 2nd House Planetary Transit Health",
        "Venus & Mars Auspicious Muhurat Windows (Next 60 Days)",
        "Rahu Kaal & Gulika Kaal Avoidance Times",
        "Color & Vehicle/Property Type Astrological Resonance",
        "Consecration (Puja) Ritual for Lifetime Asset Protection",
      ],
    },
    {
      id: "yearly_gochar",
      title: "🪐 1-Year Rolling Transit & Sade Sati Dossier",
      tagline: "Month-by-month predictions based on Saturn, Jupiter & Rahu movements.",
      price: "₹129",
      paise: 12900,
      vargas: ["D1", "D9", "Shani Sade Sati", "Gochar"],
      badge: "📅 12-Month Roadmap",
      badgeColor: "bg-[#3c2880] text-white",
      deliveryTime: "60 Seconds Delivery",
      description:
        "Your personalized 12-month cosmic weather forecast. Tracks Saturn's Sade Sati phase, Jupiter's expansive blessings, and Rahu-Ketu axis shifts month by month.",
      sections: [
        "Overall Year Score & Dominant Planetary Influences",
        "Month-by-Month Detailed Career, Money & Health Forecast",
        "Shani Sade Sati / Dhaiya Status & Custom Protection",
        "Jupiter Transit (Guru Gochar) House Blessings",
        "High-Alert Dates vs Golden Breakthrough Periods",
      ],
    },
    {
      id: "astro_sound",
      title: "🎵 Astro-Sound Listening Guide",
      tagline: "Paid listening dossier temporarily paused while its promised delivery is verified.",
      price: "₹79",
      paise: 7900,
      vargas: ["Astro-Sound", "Planetary Hz", "Beej Sound"],
      badge: "⏸️ Temporarily Paused",
      badgeColor: "bg-amber-700 text-white",
      deliveryTime: "Paid report paused",
      description:
        "The free Astro Sound engine remains available in your dashboard. We have paused this separate paid PDF because its listening guide and audio delivery are not yet included in the downloadable report.",
      temporarilyUnavailable:
        "This paid report is temporarily unavailable while its promised listening guide and audio delivery are being rebuilt. The free Astro Sound engine remains available in your dashboard.",
      sections: [
        "Paid listening guide is being rebuilt",
        "No audio download is included in this paused offer",
      ],
    },
    {
      id: "sarvatobhadra_single",
      title: "📊 Sarvatobhadra Transit & Trading Hit Radar",
      tagline: "28-nakshatra cosmic grid scanning cross-ray vedhas on your natal planets.",
      price: "₹149",
      paise: 14900,
      vargas: ["Sarvatobhadra", "28 Nakshatras", "Vedha Ray"],
      badge: "📈 Speculation Tech",
      badgeColor: "bg-[#059669] text-white",
      deliveryTime: "Instant 45s",
      description:
        "The ancient secret of kings and modern financial astrologers. Uses the 28-nakshatra Sarvatobhadra Chakra to detect front, right, and left vedha hits on your natal points.",
      sections: [
        "28-Nakshatra (including Abhijit) Sarvatobhadra Grid Mapping",
        "Panchaka (Janma, Karma, Sanghatika, Samudayika, Vainashika) Nakshatra Vedha",
        "Malefic Cross-Rays (Saturn, Mars, Rahu) on Natal Sun & Moon",
        "High-Risk Market Exposure Dates vs Bullish Expansion Windows",
        "Protective Planetary Yantra for Financial Defense",
      ],
    },
    {
      id: "special_lagnas_single",
      title: "👑 Special Lagnas: Hora & Sree Lagna Wealth Dossier",
      tagline: "Independent wealth degree calculations: Hora Lagna (HL) & Sree Lagna (SL).",
      price: "₹89",
      paise: 8900,
      vargas: ["Hora Lagna", "Sree Lagna", "Ghati Lagna"],
      badge: "💰 Secret Wealth Degrees",
      badgeColor: "bg-[#c8a030] text-[#FAF7F2]",
      deliveryTime: "Instant 30s",
      description:
        "Parashara's hidden wealth ascendants. While normal Lagna shows physical self, Hora Lagna governs monetary influx and Sree Lagna governs Lakshmi's permanent blessings.",
      sections: [
        "Exact Degrees of Hora Lagna (HL) & Sree Lagna (SL)",
        "Benefic Planetary Aspects on Wealth Ascendants",
        "Ghati Lagna (GL) Power, Authority & Political Elevation Capacity",
        "Timing of Multi-Fold Financial Liquidity Events",
        "Special Lakshmi & Kuber Yantras Aligned to Your Sree Lagna",
      ],
    },
    {
      id: "atmakaraka_soul_single",
      title: "👁️ Atmakaraka & Jaimini Soul Purpose Dossier",
      tagline: "The king planet of your chart: soul desires, karmic lessons & Ishta Devata.",
      price: "₹89",
      paise: 8900,
      vargas: ["Atmakaraka", "Karakamsa", "Ishta Devata"],
      badge: "🧘 Soul Mission",
      badgeColor: "bg-[#7c3aed] text-white",
      deliveryTime: "Instant 30s",
      description:
        "In Jaimini astrology, the planet with the highest longitude is the Atmakaraka — the king of the chart representing the soul's incarnation journey, past debts, and ultimate mission.",
      sections: [
        "Atmakaraka Planet Identification & Inherent Soul Desires",
        "Karakamsa Lagna in D-9 Navamsha: Higher Spiritual Identity",
        "Identification of Your Specific Ishta Devata for Liberation (Moksha)",
        "Amatyakaraka Alignment: Selecting a Career in Sync with Soul Purpose",
        "Daily Sadhana & Contemplation Protocol for Inner Peace",
      ],
    },
    {
      id: "ashtakavarga_bindus_single",
      title: "🔢 Ashtakavarga 337-Bindus Strength Matrix",
      tagline: "Mathematical point distribution across all 12 houses and 7 planets.",
      price: "₹79",
      paise: 7900,
      vargas: ["Sarvashtakavarga", "Bhinnashtakavarga", "Kakshya"],
      badge: "📊 Pure Math",
      badgeColor: "bg-[#0284c7] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Eliminates astrologer subjectivity. The 337-bindu Ashtakavarga matrix calculates objective scores (0 to 8 points) for every house, revealing where luck flows and where friction exists.",
      sections: [
        "Sarvashtakavarga (SAV) Complete 12-House Numerical Heatmap",
        "11th House (Gains) vs 12th House (Losses) Bindu Balance Ratio",
        "Transit Activation via Kakshya System for Crucial Life Steps",
        "Low-Bindu House Strengthening & Energy Conservation Strategies",
        "Samudaya Ashtakavarga Lifetime Financial Accumulation Potential",
      ],
    },
    {
      id: "medical_roga_single",
      title: "🏥 Medical Astrology & Organ Vulnerability Audit",
      tagline: "6th, 8th & 12th house disease patterns, Tridosha balance & vital organs.",
      price: "₹79",
      paise: 7900,
      vargas: ["Medical Kundli", "Tridosha", "Roga Bhava"],
      badge: "⚕️ Health Shield",
      badgeColor: "bg-[#e11d48] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Deep Ayurvedic-astrological preventive health analysis. Analyzes planetary rulers of the 6th house (diseases), 8th house (chronic ailments), and Lagnesh vitality.",
      sections: [
        "Constitutional Prakriti: Vata, Pitta, and Kapha Astrological Breakdown",
        "Vulnerable Organ Mapping Based on Zodiac Sign Significations",
        "Dasha-Antardasha Health Hazard Timing & Caution Windows",
        "Sun-Saturn & Mars-Moon Afflictions: Cardiovascular & Nervous Health",
        "Dietary, Lifestyle & Ayurvedic Herbal Recommendations",
      ],
    },
    {
      id: "cognitive_mind_single",
      title: "🧠 Cognitive Mind & Emotional Stress Decoder",
      tagline: "Moon-Mercury-Rahu axis, emotional triggers, anxiety & mental clarity.",
      price: "₹69",
      paise: 6900,
      vargas: ["Manas Bhava", "Moon-Mercury", "Chitta Shudhi"],
      badge: "🧘 Mental Peace",
      badgeColor: "bg-[#d97706] text-white",
      deliveryTime: "Instant 30s",
      description:
        "Decodes psychological wiring. Analyzes Moon (emotions/subconscious), Mercury (analytical intellect/nervous system), and Rahu (obsessions/overthinking) for clarity and calm.",
      sections: [
        "Moon Sign & Nakshatra Emotional Vulnerability & Stress Triggers",
        "Mercury Retrogression & Combustion: Processing Style & Overthinking",
        "Kemadruma & Rahu-Chandra Grahan Yoga: Releasing Deep-Seated Anxiety",
        "Circadian Rhythm & Bedtime Astrological Grounding Techniques",
        "Breathwork (Pranayama) & Beej Mantras Tailored to Your Mind Chart",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1A1A] font-sans selection:bg-[#c8a030]/20 selection:text-[#1A1A1A] flex flex-col justify-between">
      {/* Sacred Header */}
      <header className="border-b border-[#c8a030]/20 bg-[#FAF7F2]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3c2880] to-[#c8a030] flex items-center justify-center text-[#FAF7F2] text-sm shadow-sm group-hover:scale-105 transition-transform">
              ✦
            </span>
            <span className="font-serif text-2xl font-bold tracking-tight text-[#1A1A1A]">
              AstroLife <span className="text-[#c8a030] italic font-normal">Sanctuary</span>
            </span>
          </Link>

          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c8a030]/10 text-[#a07820] border border-[#c8a030]/30">
              <span className="w-2 h-2 rounded-full bg-[#16a34a] animate-pulse"></span>
              35+ Engines Ready
            </span>
            <Link
              href="/checkout"
              className="text-[#6B635B] hover:text-[#1A1A1A] transition-colors"
            >
              Consultations
            </Link>
            <Link
              href="/dashboard"
              className="text-[#c8a030] hover:text-[#a07820] transition-colors font-semibold"
            >
              Dashboard →
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 flex-1 w-full">
        <p className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          The current paid downloadable PDF contains 9 shared pages. Some specialized modules described below are not yet included in that PDF. The separate Astro-Sound paid report is temporarily unavailable; saved purchase records remain unchanged.
        </p>
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.2em] uppercase text-[#c8a030] mb-3">
            <span>✦</span>
            <span>Certified Personalized Parashari Shastra Dossiers • Moshier Analytical Ephemeris 0.01°</span>
            <span>✦</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#1A1A1A] leading-tight">
            Specialized Cosmic <em className="italic text-[#c8a030] font-normal">Dossiers</em>
          </h1>
          <p className="mt-3 text-[#6B635B] text-sm sm:text-base leading-relaxed">
            Explore personalized shastric dossiers
            synthesized from your exact astronomical coordinates by our 35+ Parashari & Jaimini calculation modules.
          </p>
        </div>

        {/* 4-Pillar Shastric Trust Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-4xl mx-auto mb-10 text-center">
          <div className="p-3.5 rounded-2xl bg-white border border-[#E7DFD5] shadow-xs flex flex-col items-center">
            <span className="text-base mb-1">🏛️</span>
            <div className="text-[11px] font-bold text-[#1A1A1A]">100% Classical Shastra</div>
            <div className="text-[9.5px] text-[#6B635B]">Parashari & Jaimini Sutras</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#E7DFD5] shadow-xs flex flex-col items-center">
            <span className="text-base mb-1">📐</span>
            <div className="text-[11px] font-bold text-[#1A1A1A]">Moshier Ephemeris 0.01°</div>
            <div className="text-[9.5px] text-[#6B635B]">Astronomical Precision</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#E7DFD5] shadow-xs flex flex-col items-center">
            <span className="text-base mb-1">⚡</span>
            <div className="text-[11px] font-bold text-[#1A1A1A]">Instant 60s Delivery</div>
            <div className="text-[9.5px] text-[#6B635B]">Personalized Official PDF</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-[#E7DFD5] shadow-xs flex flex-col items-center">
            <span className="text-base mb-1">🛡️</span>
            <div className="text-[11px] font-bold text-[#1A1A1A]">Pure Vedic Remedies</div>
            <div className="text-[9.5px] text-[#6B635B]">Zero Gemstone Upsells</div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex p-1.5 rounded-2xl bg-[#FFFFFF] border border-[#E7DFD5] shadow-sm max-w-full overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("master")}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                activeTab === "master"
                  ? "bg-[#FAF7F2] text-[#1A1A1A] shadow-sm border border-[#c8a030]/50 font-bold"
                  : "text-[#6B635B] hover:text-[#1A1A1A]"
              }`}
            >
              <span>🌟</span>
              <span>8 Power Dossiers</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#16a34a]/15 text-[#15803d] font-bold">
                ₹499 (67% OFF)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("single")}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                activeTab === "single"
                  ? "bg-[#FAF7F2] text-[#1A1A1A] shadow-sm border border-[#c8a030]/50 font-bold"
                  : "text-[#6B635B] hover:text-[#1A1A1A]"
              }`}
            >
              <span>⚡</span>
              <span>Single & Flagship Tools</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#c8a030]/15 text-[#a07820] font-bold">
                Flagship ₹999
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("sovereign")}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                activeTab === "sovereign"
                  ? "bg-[#FAF7F2] text-[#1A1A1A] shadow-sm border border-[#c8a030]/50 font-bold"
                  : "text-[#6B635B] hover:text-[#1A1A1A]"
              }`}
            >
              <span>👑</span>
              <span>Sovereign All-Access Pass</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#16a34a]/15 text-[#16a34a] font-bold">
                Save 67% • ₹1,999
              </span>
            </button>
          </div>
        </div>

        {/* Seeker Input Details Bar */}
        <div ref={deliveryFormRef} className="bg-[#FFFFFF] border-2 border-[#c8a030]/60 rounded-3xl p-6 mb-12 max-w-4xl mx-auto shadow-[0_8px_30px_rgba(200,160,48,0.12)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7DFD5]">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#c8a030] flex items-center gap-1.5">
                <span>✦</span> Step 1: Cosmic Identity & Natal Anchor
              </span>
              <p className="text-[11px] text-[#6B635B] mt-0.5">
                Exact birth coordinates are required for Moshier Analytical Ephemeris precision
              </p>
            </div>
            {activeNatalChart && customerDob && customerCity ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16a34a]/10 border border-[#16a34a]/30 text-[#16a34a] text-[11px] font-semibold">
                <span>✓</span>
                <span>Anchor Verified: {activeNatalChart.lagnaRashi} Lagna · {activeNatalChart.planets?.["Moon"]?.sign} Moon ({activeNatalChart.planets?.["Moon"]?.nakshatra})</span>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-[#b45309] bg-[#b45309]/10 px-3 py-1 rounded-full">
                ⚠️ Complete birth details below to calculate custom dossier
              </span>
            )}
          </div>

          {formValidationError && (
            <div className="mt-3 p-3 rounded-xl bg-[#e11d48]/10 border border-[#e11d48]/30 text-[#e11d48] text-xs font-medium flex items-center gap-2">
              <span>⚠️</span>
              <span>{formValidationError}</span>
            </div>
          )}

          <div className="mt-4 max-w-md">
            <label htmlFor="saved-report-chart" className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
              Use a saved birth chart
            </label>
            <select
              id="saved-report-chart"
              value={selectedSavedChartId}
              onChange={(event) => void handleSavedChartChange(event.target.value)}
              disabled={loadingSavedChart}
              className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all disabled:opacity-60"
            >
              <option value="current">{hasUserChart ? `Current chart · ${chart.name}` : "Enter birth details below"}</option>
              {savedCharts.length === 0 && (
                <option value="" disabled>No saved charts found</option>
              )}
              {savedCharts.map((saved) => (
                <option key={saved.id} value={saved.id}>
                  {saved.name} · {saved.dob} · {saved.city}{saved.isPrimary ? " · Primary" : ""}
                </option>
              ))}
            </select>
            {loadingSavedChart && <p className="mt-1 text-[11px] text-[#6B635B]">Loading selected chart…</p>}
            {savedChartError && <p role="alert" className="mt-1 text-[11px] text-[#b45309]">{savedChartError}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Full Name *
              </label>
              <input
                id="seeker-name-input"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Seeker Name (e.g. Rahul Sharma)"
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] placeholder-[#9C948A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Date of Birth *
              </label>
              <input
                id="seeker-dob-input"
                type="date"
                required
                value={customerDob}
                onChange={(e) => setCustomerDob(e.target.value)}
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Time of Birth (Approx) *
              </label>
              <input
                id="seeker-tob-input"
                type="time"
                required
                value={customerTob}
                onChange={(e) => setCustomerTob(e.target.value)}
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Birth City / Place *
              </label>
              <input
                id="seeker-city-input"
                type="text"
                required
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                placeholder="City (e.g. Mumbai, Delhi, London)"
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] placeholder-[#9C948A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Email for PDF Dispatch *
              </label>
              <input
                id="seeker-email-input"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] placeholder-[#9C948A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Mobile Number (Optional)
              </label>
              <input
                id="seeker-phone-input"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] placeholder-[#9C948A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label htmlFor="seeker-gender-input" className="block text-[10px] font-bold uppercase tracking-wider text-[#6B635B] mb-1">
                Gender (Remedial Lateralization)
              </label>
              <select
                id="seeker-gender-input"
                value={effectiveGender}
                onChange={(e) => setCustomerGender(e.target.value)}
                className="w-full bg-[#FAF7F2] border border-[#E7DFD5] rounded-xl px-3.5 py-2.5 text-xs text-[#1A1A1A] focus:outline-none focus:border-[#c8a030] focus:bg-white transition-all"
              >
                <option value="">Prefer not to specify (Neutral)</option>
                <option value="male">Male (Dakshina Anga)</option>
                <option value="female">Female (Vama Anga)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Success Modal / Banner */}
        {purchasedReport && (
          <div className="mb-10 max-w-3xl mx-auto p-6 rounded-2xl bg-[#16a34a]/10 border-2 border-[#16a34a]/40 text-[#16a34a] space-y-3 animate-fade-in shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-bold">
                <span>✦</span>
                <span>Payment Verified! Generating {purchasedReport.title}</span>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[#16a34a] text-white font-semibold">
                HMAC-SHA256 Verified
              </span>
            </div>
            <p className="text-xs text-[#2e5e3b] leading-relaxed">
              Your transaction of <strong>{purchasedReport.price}</strong> has been confirmed. Our
              astrological engines are compiling your custom charts. You can download your
              comprehensive PDF below or access it anytime in your dashboard.
            </p>
            <div className="text-[11px] font-mono bg-white/90 p-2.5 rounded-lg border border-[#16a34a]/20 text-[#4A4238] space-y-0.5">
              <div>Order: <span className="font-semibold text-[#1A1A1A]">{purchasedReport.order_id}</span></div>
              <div>Payment: <span className="font-semibold text-[#1A1A1A]">{purchasedReport.payment_id}</span></div>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleDownloadDossier(purchasedReport)}
                disabled={downloading}
                className="flex-1 text-center py-2.5 px-4 rounded-xl bg-[#16a34a] text-white font-semibold text-xs tracking-wider uppercase shadow-sm hover:bg-[#15803d] transition-colors flex items-center justify-center gap-2"
              >
                {downloading ? (
                  <>
                    <span className="animate-spin text-xs">⟳</span>
                    <span>Generating Official Personalized PDF...</span>
                  </>
                ) : (
                  <>
                    <span>📥</span>
                    <span>Download Official Personalized PDF Dossier</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleOpenHtmlPrintPreview(purchasedReport, false)}
                disabled={downloading}
                className="py-2.5 px-4 text-center rounded-xl bg-white border border-[#c8a030]/60 text-[#8B6B16] font-semibold text-xs transition-colors hover:bg-[#FAF7F2] disabled:opacity-60"
              >
                ✦ View 24-Page Luxury Preview &amp; Print PDF
              </button>
              <Link
                href="/dashboard"
                className="py-2.5 px-4 text-center rounded-xl bg-white border border-[#16a34a]/40 text-[#16a34a] font-semibold text-xs transition-colors hover:bg-slate-50"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Tab Content 1: 4-in-1 Power Bundles */}
        {activeTab === "master" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {packageReports.map((report) => {
                const isExpanded = expandedReportId === report.id;
                return (
                  <div
                    key={report.id}
                    className={`bg-[#FFFFFF] border rounded-2xl p-6 sm:p-7 relative transition-all duration-300 flex flex-col justify-between hover:shadow-lg ${
                      report.popular
                        ? "border-[#c8a030] shadow-[0_8px_30px_rgba(200,160,48,0.15)]"
                        : "border-[#E7DFD5]"
                    }`}
                  >
                    {report.badge && (
                      <div
                        className={`absolute -top-3 left-6 text-[10px] font-bold uppercase tracking-widest px-3 py-0.5 rounded-full shadow-sm ${report.badgeColor}`}
                      >
                        {report.badge}
                      </div>
                    )}

                    <div>
                      {/* Vargas Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-3 mt-1">
                        {report.vargas.map((vg, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E7DFD5] text-[#6B635B]"
                          >
                            {vg}
                          </span>
                        ))}
                      </div>

                      <h3 className="font-serif text-xl font-bold text-[#1A1A1A] mb-1">
                        {report.title}
                      </h3>
                      <p className="text-xs font-medium text-[#c8a030] mb-3">
                        {report.tagline}
                      </p>

                      <div className="flex items-baseline gap-2 mb-3">
                        {report.temporarilyUnavailable ? (
                          <span className="text-sm font-bold text-amber-800">Temporarily unavailable</span>
                        ) : (
                          <>
                            <span className="font-serif text-3xl font-bold text-[#1A1A1A]">
                              {report.price}
                            </span>
                            {report.originalPrice && (
                              <span className="text-xs line-through text-[#9C948A] font-medium">
                                {report.originalPrice}
                              </span>
                            )}
                            {report.discountBadge && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#16a34a]/10 text-[#15803d] border border-[#16a34a]/30">
                                {report.discountBadge}
                              </span>
                            )}
                          </>
                        )}
                        <span className="text-xs text-[#6B635B] font-medium">
                          • Personalized Dossier
                        </span>
                      </div>

                      <p className="text-xs text-[#6B635B] leading-relaxed mb-4">
                        {report.description}
                      </p>

                      {/* Accordion: What's Inside */}
                      <div className="mb-5 pt-3 border-t border-[#E7DFD5]">
                        <button
                          type="button"
                          onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                          className="w-full flex items-center justify-between text-xs font-semibold text-[#4A4238] hover:text-[#c8a030] transition-colors"
                        >
                          <span className="flex items-center gap-1.5">
                            <span>📜</span>
                            <span>See what&apos;s inside ({report.sections.length} core sections)</span>
                          </span>
                          <span className="text-sm">{isExpanded ? "▲" : "▼"}</span>
                        </button>

                        {isExpanded && (
                          <ul className="mt-3 space-y-2 text-[11px] text-[#6B635B] bg-[#FAF7F2] p-3 rounded-xl border border-[#E7DFD5] animate-fade-in">
                            {report.sections.map((sec, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-[#c8a030] text-xs mt-0.5">✦</span>
                                <span>{sec}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Razorpay Buy Button & Sample Preview */}
                    <div className="pt-2">
                      <RazorpayCheckoutButton
                        amount={report.paise}
                        currency="INR"
                        notes={{ product_type: "report", report_id: report.id }}
                        name="AstroLife"
                        description={`${report.title} • ${report.price}`}
                        buttonText={`Unlock Full Personalized Dossier · ${report.price}`}
                        onBeforeCheckout={requireCustomerContact}
                        prefill={{
                          name: customerName,
                          email: customerEmail,
                          contact: customerPhone,
                        }}
                        onSuccess={(data) => handlePurchaseSuccess(report, data)}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setPreviewPageIndex(0);
                          setPreviewModalReport(report);
                        }}
                        className="w-full mt-2 py-2 px-3 rounded-xl border border-[#c8a030]/50 text-[#a07820] bg-white hover:bg-[#FAF7F2] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      >
                        <span>📖</span>
                        <span>Interactive Flipbook Preview (5 Pages)</span>
                      </button>

                      <div className="text-[11px] text-center text-[#9C948A] mt-2 flex items-center justify-center gap-1">
                        <span>⚡ {report.deliveryTime}</span>
                        <span>•</span>
                        <span>PDF forever</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Content 2: Single-Engine Tools */}
        {activeTab === "single" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {singleEngineReports.map((report) => {
                const isExpanded = expandedReportId === report.id;
                return (
                  <div
                    key={report.id}
                    className={`rounded-2xl p-6 sm:p-7 relative transition-all duration-300 flex flex-col justify-between hover:shadow-lg ${
                      report.popular
                        ? "border-2 border-[#c8a030] shadow-[0_12px_40px_rgba(200,160,48,0.18)] md:col-span-2 lg:col-span-3 bg-gradient-to-br from-[#FFFFFF] via-[#FFFFFF] to-[#FAF7F2]"
                        : "bg-[#FFFFFF] border border-[#E7DFD5] hover:border-[#c8a030]/60"
                    }`}
                  >
                    {report.badge && (
                      <div
                        className={`absolute -top-3 left-6 text-[10px] font-bold uppercase tracking-widest px-3 py-0.5 rounded-full shadow-sm ${report.badgeColor}`}
                      >
                        {report.badge}
                      </div>
                    )}

                    <div>
                      {/* Vargas Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-3 mt-1">
                        {report.vargas.map((vg, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E7DFD5] text-[#6B635B]"
                          >
                            {vg}
                          </span>
                        ))}
                      </div>

                      <h3 className="font-serif text-lg font-bold text-[#1A1A1A] mb-1">
                        {report.title}
                      </h3>
                      <p className="text-xs font-medium text-[#c8a030] mb-3">
                        {report.tagline}
                      </p>

                      <div className="flex items-baseline gap-2 mb-3">
                        <span className="font-serif text-3xl font-bold text-[#1A1A1A]">
                          {report.price}
                        </span>
                        {report.originalPrice && (
                          <span className="text-xs line-through text-[#9C948A] font-medium">
                            {report.originalPrice}
                          </span>
                        )}
                        {report.discountBadge && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#16a34a]/10 text-[#15803d] border border-[#16a34a]/30">
                            {report.discountBadge}
                          </span>
                        )}
                        <span className="text-xs text-[#6B635B] font-medium">
                          • One-time unlock
                        </span>
                      </div>

                      <p className="text-xs text-[#6B635B] leading-relaxed mb-4">
                        {report.description}
                      </p>

                      {/* Accordion: What's Inside */}
                      <div className="mb-5 pt-3 border-t border-[#E7DFD5]">
                        <button
                          type="button"
                          onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                          className="w-full flex items-center justify-between text-xs font-semibold text-[#4A4238] hover:text-[#c8a030] transition-colors"
                        >
                          <span className="flex items-center gap-1.5">
                            <span>🔬</span>
                            <span>See what&apos;s inside ({report.sections.length} metrics)</span>
                          </span>
                          <span className="text-sm">{isExpanded ? "▲" : "▼"}</span>
                        </button>

                        {isExpanded && (
                          <ul className="mt-3 space-y-2 text-[11px] text-[#6B635B] bg-[#FAF7F2] p-3 rounded-xl border border-[#E7DFD5] animate-fade-in">
                            {report.sections.map((sec, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-[#c8a030] text-xs mt-0.5">✦</span>
                                <span>{sec}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Razorpay Buy Button & Sample Preview */}
                    <div className="pt-2">
                      {report.temporarilyUnavailable ? (
                        <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                          {report.temporarilyUnavailable}
                        </div>
                      ) : (
                        <RazorpayCheckoutButton
                          amount={report.paise}
                          currency="INR"
                          notes={{ product_type: "report", report_id: report.id }}
                          name="AstroLife"
                          description={`${report.title} • ${report.price}`}
                          buttonText={`Unlock for ${report.price}`}
                          onBeforeCheckout={requireCustomerContact}
                          prefill={{
                            name: customerName,
                            email: customerEmail,
                            contact: customerPhone,
                          }}
                          onSuccess={(data) => handlePurchaseSuccess(report, data)}
                        />
                      )}

                      {report.temporarilyUnavailable ? (
                        <Link
                          href="/dashboard/astro-sound"
                          className="w-full mt-2 py-2 px-3 rounded-xl border border-[#3c2880]/30 text-[#3c2880] bg-white hover:bg-[#FAF7F2] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                        >
                          🎵 Open the free Astro Sound engine
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewPageIndex(0);
                            setPreviewModalReport(report);
                          }}
                          className="w-full mt-2 py-2 px-3 rounded-xl border border-[#3c2880]/30 text-[#3c2880] bg-white hover:bg-[#FAF7F2] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                        >
                          <span>📖</span>
                          <span>Interactive Flipbook Preview</span>
                        </button>
                      )}

                      <div className="text-[11px] text-center text-[#9C948A] mt-2 flex items-center justify-center gap-1">
                        <span>⚡ {report.deliveryTime}</span>
                        <span>•</span>
                        <span>Instant Access</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Content 3: Sovereign Pass & B2B Studio */}
        {activeTab === "sovereign" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Sovereign Annual Pass */}
            <div className="bg-[#FFFFFF] border-2 border-[#c8a030] rounded-3xl p-8 relative shadow-[0_16px_40px_rgba(200,160,48,0.22)] flex flex-col justify-between">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#c8a030] to-[#a07820] text-[#FAF7F2] text-[10px] font-bold uppercase tracking-widest px-4 py-1 rounded-full shadow-sm">
                🔥 Best Value • Save 67%
              </div>

              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-[#a07820]">
                  For Seekers & Families
                </span>
                <h3 className="font-serif text-3xl font-bold text-[#1A1A1A] mt-1 mb-2">
                  AstroLife Sovereign Annual Pass
                </h3>
                <p className="text-xs text-[#6B635B] mb-6 leading-relaxed">
                  Unlock every single report, all 8 power packages, and all 35+ specialized astrological engines for a full
                  365 days. Zero per-report fees.
                </p>

                <div className="flex items-baseline gap-2 mb-6">
                  <span className="font-serif text-5xl font-bold text-[#1A1A1A]">₹1,999</span>
                  <span className="text-sm line-through text-[#9C948A] font-medium">₹5,999</span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#16a34a]/10 text-[#15803d] border border-[#16a34a]/30">
                    67% OFF
                  </span>
                  <span className="text-xs text-[#6B635B] font-medium">/ full year</span>
                </div>

                <div className="h-[1px] bg-[#E7DFD5] mb-6"></div>

                <ul className="space-y-3 mb-8 text-xs text-[#4A4238]">
                  <li className="flex items-start gap-2">
                    <span className="text-[#c8a030]">✦</span>
                    <span><strong>All 8 Power Personalized Dossiers</strong> (Union, Wealth, Protection, Space, Trading, Soul, Medical, Muhurat) included</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#c8a030]">✦</span>
                    <span><strong>90-Year Destiny Curve Flagship</strong> Lifetime dossier included</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#c8a030]">✦</span>
                    <span><strong>All 35+ Engines</strong> (D-1 to D-60, KP, BTR, Palmistry, Astro-Sound) unlocked</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#c8a030]">✦</span>
                    <span>Unlimited Astrologer Chat across all specialized agents</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#c8a030]">✦</span>
                    <span>Watermark-free High Resolution PDF report exports</span>
                  </li>
                </ul>
              </div>

              <RazorpayCheckoutButton
                amount={199900}
                currency="INR"
                name="AstroLife"
                description="AstroLife Sovereign Annual Pass • ₹1,999/yr"
                buttonText="Get 1-Year Sovereign Pass · ₹1,999"
                onBeforeCheckout={requireCustomerContact}
                prefill={{
                  name: customerName,
                  email: customerEmail,
                  contact: customerPhone,
                }}
                onSuccess={(data) => {
                  setPurchasedReport({
                    id: "sovereign_pass",
                    title: "AstroLife Sovereign Annual Pass",
                    price: "₹1,999",
                    order_id: data.order_id,
                    payment_id: data.payment_id,
                    signature: data.signature,
                  });
                }}
              />
            </div>

            {/* B2B Astrologer Studio */}
            <div className="bg-[#FFFFFF] border border-[#3c2880]/30 rounded-3xl p-8 relative shadow-md flex flex-col justify-between">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#3c2880] text-[#FAF7F2] text-[10px] font-bold uppercase tracking-widest px-4 py-1 rounded-full shadow-sm">
                ⭐ Professional SaaS
              </div>

              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-[#3c2880]">
                  For Practicing Astrologers & Consultancies
                </span>
                <h3 className="font-serif text-3xl font-bold text-[#1A1A1A] mt-1 mb-2">
                  Astrologer Pro Studio SaaS
                </h3>
                <p className="text-xs text-[#6B635B] mb-6 leading-relaxed">
                  Turn AstroLife&apos;s 35+ engines into your commercial consultation suite with
                  white-label client branding.
                </p>

                <div className="flex items-baseline gap-1 mb-6">
                  <span className="font-serif text-5xl font-bold text-[#1A1A1A]">₹1,999</span>
                  <span className="text-xs text-[#6B635B] font-medium">/ month (Cancel anytime)</span>
                </div>

                <div className="h-[1px] bg-[#E7DFD5] mb-6"></div>

                <ul className="space-y-3 mb-8 text-xs text-[#4A4238]">
                  <li className="flex items-start gap-2">
                    <span className="text-[#3c2880]">✦</span>
                    <span><strong>White-Label PDF Reports:</strong> Print your own name, logo and phone number on client PDFs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#3c2880]">✦</span>
                    <span><strong>Unlimited Client Charts:</strong> Save and manage hundreds of client Kundlis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#3c2880]">✦</span>
                    <span>Full D-1 to D-60, BTR, KP Sub-Lord, Sarvatobhadra & Ashtakavarga tools</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#3c2880]">✦</span>
                    <span>Priority commercial support & calculation verification</span>
                  </li>
                </ul>
              </div>

              <RazorpayCheckoutButton
                amount={199900}
                currency="INR"
                name="AstroLife"
                description="Astrologer Pro Studio SaaS • ₹1,999/mo"
                buttonText="Subscribe to Astrologer Studio · ₹1,999"
                onBeforeCheckout={requireCustomerContact}
                prefill={{
                  name: customerName,
                  email: customerEmail,
                  contact: customerPhone,
                }}
                onSuccess={(data) => {
                  setPurchasedReport({
                    id: "astrologer_studio",
                    title: "Astrologer Pro Studio SaaS",
                    price: "₹1,999",
                    order_id: data.order_id,
                    payment_id: data.payment_id,
                  });
                }}
              />
            </div>
          </div>
        )}

        {/* Trust Badges Footer Bar */}
        <div className="mt-16 pt-8 border-t border-[#E7DFD5] grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs text-[#6B635B]">
          <div className="p-4 rounded-2xl bg-white border border-[#E7DFD5]">
            <span className="text-2xl block mb-1">⚡</span>
            <span className="font-bold text-[#1A1A1A] block">Instant Generation</span>
            <span>PDF ready in 30-60 secs</span>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#E7DFD5]">
            <span className="text-2xl block mb-1">🔒</span>
            <span className="font-bold text-[#1A1A1A] block">256-Bit SSL</span>
            <span>Bank-grade security</span>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#E7DFD5]">
            <span className="text-2xl block mb-1">🛡️</span>
            <span className="font-bold text-[#1A1A1A] block">Zero Recurring Trap</span>
            <span>Pay once, keep PDF forever</span>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#E7DFD5]">
            <span className="text-2xl block mb-1">👑</span>
            <span className="font-bold text-[#1A1A1A] block">35+ Vedic Engines</span>
            <span>Moshier Ephemeris accuracy</span>
          </div>
        </div>

        {/* Purchase Success & Instant PDF Download Modal */}
        {purchasedReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-[#FAF7F2] border-2 border-[#c8a030] rounded-3xl p-6 sm:p-8 max-w-lg w-full text-center shadow-2xl relative">
              <button
                type="button"
                onClick={() => setPurchasedReport(null)}
                className="absolute top-4 right-4 text-[#6B635B] hover:text-[#1A1A1A] text-lg font-bold p-1 rounded-full w-8 h-8 flex items-center justify-center bg-black/5 hover:bg-black/10 transition-colors"
                aria-label="Close dialog"
              >
                ✕
              </button>

              <div className="w-16 h-16 rounded-full bg-[#16a34a]/15 text-[#16a34a] text-3xl flex items-center justify-center mx-auto mb-4 border border-[#16a34a]/30">
                ✓
              </div>

              <span className="text-[11px] font-bold uppercase tracking-widest text-[#a07820] block mb-1">
                Payment Verified • Sacred Dossier Generated
              </span>

              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#1A1A1A] mb-2">
                {purchasedReport.title}
              </h3>

              <p className="text-xs text-[#6B635B] mb-5 leading-relaxed">
                Your print-ready mathematical Shastra dossier is fully calculated and compiled. Click below to download your official vector PDF report.
              </p>

              {/* Transaction details card */}
              <div className="bg-white border border-[#E7DFD5] rounded-2xl p-4 mb-6 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#6B635B]">Order ID:</span>
                  <span className="font-mono text-[#1A1A1A] font-semibold">{purchasedReport.order_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B635B]">Payment ID:</span>
                  <span className="font-mono text-[#1A1A1A] font-semibold">{purchasedReport.payment_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B635B]">Seeker Name:</span>
                  <span className="text-[#1A1A1A] font-semibold">{customerName || chart?.name || "Sacred Seeker"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B635B]">Delivery Mode:</span>
                  <span className="text-[#16a34a] font-semibold">Instant Vector PDF (Lifetime Access)</span>
                </div>
              </div>

              {/* Official Email PDF Delivery Card */}
              <div className="bg-[#FAF7F2] border border-[#c8a030]/40 rounded-2xl p-4 mb-5 text-left shadow-inner">
                <div className="flex items-center justify-between text-xs font-semibold text-[#1A1A1A] mb-1">
                  <span className="flex items-center gap-1.5">
                    <span>✉️</span>
                    <span>Official Email PDF Delivery</span>
                  </span>
                  {emailSentStatus && (
                    <span className="text-[11px] font-bold text-[#16a34a] bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                      {emailSentStatus}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#6B635B] mb-2.5">
                  Receive an official vector copy attached directly to your email inbox:
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={modalInputEmail}
                    onChange={(e) => setModalInputEmail(e.target.value)}
                    placeholder="Enter email (e.g. name@gmail.com)"
                    className="flex-1 px-3 py-2 text-xs rounded-xl bg-white border border-[#E7DFD5] text-[#1A1A1A] placeholder:text-[#9C948A] focus:outline-none focus:border-[#c8a030]"
                  />
                  <button
                    type="button"
                    disabled={emailSending || !modalInputEmail}
                    onClick={() => handleSendEmailDossier(modalInputEmail, purchasedReport)}
                    className="px-3.5 py-2 rounded-xl bg-[#c8a030] hover:bg-[#a07820] text-white text-xs font-semibold disabled:opacity-50 transition-colors flex items-center gap-1.5 shrink-0"
                  >
                    {emailSending ? (
                      <>
                        <span className="animate-spin text-xs">⟳</span>
                        <span>Sending...</span>
                      </>
                    ) : (
                      <span>Send PDF</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Instant Download Action */}
              <button
                type="button"
                disabled={downloading}
                onClick={() => handleDownloadDossier(purchasedReport)}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#c8a030] to-[#a07820] text-[#FAF7F2] font-semibold text-sm shadow-md hover:shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {downloading ? (
                  <>
                    <span className="animate-spin text-base">⟳</span>
                    <span>Compiling Your Sacred PDF...</span>
                  </>
                ) : (
                  <>
                    <span>📥</span>
                    <span>Download Sacred Dossier (PDF)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={downloading}
                onClick={() => handleOpenHtmlPrintPreview(purchasedReport, false)}
                className="w-full py-2.5 px-4 rounded-xl border border-[#c8a030]/60 text-[#8B6B16] bg-white hover:bg-[#FAF7F2] text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>✦</span>
                <span>Open 24-Page Luxury Preview &amp; Save as PDF (Print)</span>
              </button>

              {/* Viral WhatsApp Share Action */}
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `I just received my official ${purchasedReport.title} from AstroLife! Download your precision Vedic life dossier here: https://www.astrolife.io/reports`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full mt-3 py-3 px-4 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <span>💬</span>
                <span>Share Confirmation on WhatsApp</span>
              </a>

              <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#6B635B]">
                <button
                  type="button"
                  onClick={() => setPurchasedReport(null)}
                  className="hover:text-[#1A1A1A] underline text-[11px]"
                >
                  Close Window
                </button>
                <span>•</span>
                <Link
                  href="/dashboard"
                  className="text-[#c8a030] hover:text-[#a07820] font-semibold text-[11px]"
                >
                  Return to Dashboard →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Interactive In-Page 5-Page Parashari Flipbook Preview Modal */}
        {previewModalReport && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-modal-title"
            onKeyDown={(e) => {
              if (e.key === "Escape") setPreviewModalReport(null);
            }}
          >
            <div className="bg-[#FAF7F2] border-2 border-[#c8a030] rounded-3xl p-5 sm:p-7 max-w-3xl w-full shadow-2xl relative max-h-[94vh] overflow-y-auto ring-1 ring-[#c8a030]/20 flex flex-col justify-between">
              <button
                type="button"
                onClick={() => setPreviewModalReport(null)}
                className="absolute top-4 right-4 text-[#6B635B] hover:text-[#1A1A1A] text-lg font-bold p-1 rounded-full w-9 h-9 flex items-center justify-center bg-black/5 hover:bg-black/10 focus:outline-none focus:ring-2 focus:ring-[#c8a030] transition-colors"
                aria-label="Close sample preview dialog"
              >
                ✕
              </button>

              <div className="text-center mb-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#a07820] block mb-1">
                  ✦ Sacred Shastra Dossier Live Flipbook Preview ✦
                </span>
                <h3
                  id="sample-modal-title"
                  className="font-serif text-2xl sm:text-3xl font-bold text-[#1A1A1A]"
                >
                  {previewModalReport.title}
                </h3>
                <p className="text-xs text-[#6B635B] mt-0.5">
                  Official Personalized Parashari Vector Dossier • Computed from Active Planetary Coordinates
                </p>
              </div>

              {/* Flipbook Page Selector Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3 border-b border-[#E7DFD5]">
                {[
                  { idx: 0, label: "1. Sacred Cover", icon: "✦" },
                  { idx: 1, label: "2. Shastric Overview", icon: "📊" },
                  { idx: 2, label: "3. D-1 Kundli Map", icon: "🪐" },
                  { idx: 3, label: "4. D-9 Navamsha", icon: "💍" },
                  { idx: 4, label: "5. Locked Vault (19 Pgs)", icon: "🔒" },
                ].map((tab) => (
                  <button
                    key={tab.idx}
                    type="button"
                    onClick={() => setPreviewPageIndex(tab.idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                      previewPageIndex === tab.idx
                        ? "bg-[#c8a030] text-[#1A1A1A] shadow-sm font-bold border border-[#c8a030]"
                        : "bg-white text-[#6B635B] hover:text-[#1A1A1A] border border-[#E7DFD5]"
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Realistic A4 Document Simulation Stage */}
              <div className="bg-white border-2 border-[#B8860B]/50 rounded-2xl p-5 sm:p-6 shadow-md text-left relative overflow-hidden mb-4 min-h-[440px] flex flex-col justify-between">
                {/* Visual Gold Corner Accent Marks */}
                <div className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#B8860B] pointer-events-none" aria-hidden="true"></div>
                <div className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#B8860B] pointer-events-none" aria-hidden="true"></div>
                <div className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#B8860B] pointer-events-none" aria-hidden="true"></div>
                <div className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#B8860B] pointer-events-none" aria-hidden="true"></div>

                {/* Top Document Rail */}
                <div className="border-b border-[#E7DFD5] pb-2.5 mb-3 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#8C6508] font-bold">✦</span>
                    <span className="font-serif font-bold text-[#8C6508] tracking-widest text-[11px]">
                      ASTROLIFE • SACRED SHASTRA ARCHIVE
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#16a34a]/15 text-[#15803d] text-[10px] font-bold border border-[#16a34a]/30">
                    Page {previewPageIndex + 1} of 5 (Sample Preview)
                  </span>
                </div>

                {/* PAGE 1: SACRED COVER */}
                {previewPageIndex === 0 && (
                  <div className="space-y-4 my-auto">
                    <div className="text-center">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#a07820] mb-1">
                        ✦ VEDIC EPHEMERIS RECORD ✦
                      </div>
                      <h4 className="font-serif text-2xl font-bold text-[#1A1A1A] mb-1.5">
                        {previewModalReport.title}
                      </h4>
                      <p className="text-xs text-[#6B635B] max-w-md mx-auto">
                        Exhaustive multi-varga astrological synthesis calculated with Moshier Analytical Ephemeris precision, Parashari principles, and Jaimini Sutras.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAF7F0] p-4 rounded-xl border border-[#E0D7C6]">
                      <div>
                        <span className="text-[#6B635B] block text-[10px] font-medium">Seeker Name</span>
                        <strong className="text-[#1A1A1A] text-sm">{customerName || activeNatalChart?.name || "Sacred Seeker"}</strong>
                      </div>
                      <div>
                        <span className="text-[#6B635B] block text-[10px] font-medium">Date & Time of Birth</span>
                        <strong className="text-[#1A1A1A] text-sm">{customerDob || activeNatalChart?.dob || "Recorded"} · {customerTob || activeNatalChart?.tob || "12:00"} {previewMeta.tzLabel}</strong>
                      </div>
                      <div>
                        <span className="text-[#6B635B] block text-[10px] font-medium">Birth Location & Coords</span>
                        <strong className="text-[#1A1A1A]">{customerCity || activeNatalChart?.city || "Recorded Location"}</strong>
                      </div>
                      <div>
                        <span className="text-[#6B635B] block text-[10px] font-medium">Lagna & Nakshatra Anchor</span>
                        <strong className="text-[#8C6508]">{activeNatalChart?.lagnaRashi || "Ascendant"} Lagna · {activeNatalChart?.planets?.["Moon"]?.nakshatra || "—"} Nakshatra</strong>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#FAF0D7] border border-[#c8a030]/35 flex items-center justify-between text-xs text-[#8C6508]">
                      <span className="flex items-center gap-2">
                        <span>✓</span>
                        <span><strong>Moshier Ephemeris 0.01° Precision:</strong> Calculated for exact longitude and latitude.</span>
                      </span>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-[#a07820]">Official Seal</span>
                    </div>
                  </div>
                )}

                {/* PAGE 2: EXECUTIVE SHASTRIC OVERVIEW */}
                {previewPageIndex === 1 && (
                  <div className="space-y-3.5 my-auto">
                    <div>
                      <h4 className="font-serif text-lg font-bold text-[#1A1A1A] mb-1">Executive Shastric Overview & Natal Indices</h4>
                      <p className="text-xs text-[#6B635B]">Core cosmic indices governing psychological temperaments, vital strength, and evolutionary soul focus.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-[#FAF7F0] border border-[#E0D7C6]">
                        <span className="text-[#8C6508] font-bold block text-[10px] uppercase">✦ Janma Rashi & Chandra Kundli</span>
                        <p className="text-[#4A4238] mt-1 text-[11.5px]">
                          Moon placed in <strong>{activeNatalChart?.planets?.["Moon"]?.sign || "—"}</strong> under <strong>{activeNatalChart?.planets?.["Moon"]?.nakshatra || "—"}</strong> nakshatra. Dispositor of psychological immunity, memory, and instincts.
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#FAF7F0] border border-[#E0D7C6]">
                        <span className="text-[#8C6508] font-bold block text-[10px] uppercase">✦ Ascendant (Lagna) Foundation</span>
                        <p className="text-[#4A4238] mt-1 text-[11.5px]">
                          Ascendant in <strong>{activeNatalChart?.lagnaRashi || "—"}</strong>. Primary vector of physical constitution, worldly dharma, and instinctual reaction patterns.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-white border border-[#E7DFD5]">
                        <span className="text-[9px] text-[#6B635B] block font-bold">TITHI</span>
                        <strong className="text-[#1A1A1A] text-[11px]">{previewMeta.tithi}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-white border border-[#E7DFD5]">
                        <span className="text-[9px] text-[#6B635B] block font-bold">VARA</span>
                        <strong className="text-[#1A1A1A] text-[11px]">{previewMeta.vara}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-white border border-[#E7DFD5]">
                        <span className="text-[9px] text-[#6B635B] block font-bold">YOGA</span>
                        <strong className="text-[#1A1A1A] text-[11px]">{previewMeta.yoga}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-white border border-[#E7DFD5]">
                        <span className="text-[9px] text-[#6B635B] block font-bold">ACTIVE DASHA</span>
                        <strong className="text-[#c8a030] text-[11px]">{previewMeta.activeDasha} MD</strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* PAGE 3: D-1 KUNDLI STAR MAP */}
                {previewPageIndex === 2 && (
                  <div className="space-y-3 my-auto">
                    <div>
                      <h4 className="font-serif text-lg font-bold text-[#1A1A1A] mb-1">Natal Star Map & Diamond Kundli (D-1)</h4>
                      <p className="text-xs text-[#6B635B]">Traditional North-Indian diamond chart mapping all 12 bhavas at the exact epoch of birth.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="p-2 rounded-xl bg-[#FAF7F0] border border-[#E0D7C6] shrink-0">
                        <KundliDiamondSvg chart={activeNatalChart} isD9={false} size={220} />
                      </div>
                      <div className="flex-1 space-y-2 text-xs w-full">
                        <div className="p-2.5 rounded-lg bg-white border border-[#E7DFD5]">
                          <span className="text-[9px] text-[#8C6508] font-bold block uppercase">Ascendant (Lagna)</span>
                          <strong className="text-[#1A1A1A]">{activeNatalChart?.lagnaRashi || "Ascendant"}</strong>
                          <p className="text-[10.5px] text-[#6B635B] mt-0.5">Physical vitality, temperament, and life purpose anchor.</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-[#E7DFD5]">
                          <span className="text-[9px] text-[#8C6508] font-bold block uppercase">Chandra Rashi</span>
                          <strong className="text-[#1A1A1A]">{activeNatalChart?.planets?.["Moon"]?.sign || "—"} ({activeNatalChart?.planets?.["Moon"]?.nakshatra || "—"})</strong>
                          <p className="text-[10.5px] text-[#6B635B] mt-0.5">Subconscious architecture and emotional responsiveness.</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-[#E7DFD5]">
                          <span className="text-[9px] text-[#c8a030] font-bold block uppercase">Active Governing Cycle</span>
                          <strong className="text-[#c8a030]">{previewMeta.activeDasha} Mahadasha</strong>
                          <p className="text-[10.5px] text-[#6B635B] mt-0.5">Primary governing energetic lifecycle at current age.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* PAGE 4: D-9 NAVAMSHA HARMONIC CHART */}
                {previewPageIndex === 3 && (
                  <div className="space-y-3 my-auto">
                    <div>
                      <h4 className="font-serif text-lg font-bold text-[#1A1A1A] mb-1">D-9 Navamsha: Soul Dharma & Maturity</h4>
                      <p className="text-xs text-[#6B635B]">The 9th harmonic division evaluates spiritual maturity, marital synastry, and refined planetary strength in the second half of life.</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="p-2 rounded-xl bg-[#FAF7F0] border border-[#E0D7C6] shrink-0">
                        <KundliDiamondSvg chart={activeNatalChart} isD9={true} size={220} />
                      </div>
                      <div className="flex-1 space-y-2 text-xs w-full">
                        <div className="p-2.5 rounded-lg bg-white border border-[#E7DFD5]">
                          <span className="text-[9px] text-[#8C6508] font-bold block uppercase">✦ Navamsha Harmonic Potency</span>
                          <p className="text-[11px] text-[#4A4238] mt-0.5">Reveals internal character, subconscious spiritual direction, and marriage partner alignment.</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-[#E7DFD5]">
                          <span className="text-[9px] text-[#8C6508] font-bold block uppercase">✦ Vargottama Planets</span>
                          <p className="text-[11px] text-[#4A4238] mt-0.5">Planets occupying identical signs in D1 and D9 acquire sovereign potency (Vargottama bala), acting as unyielding shields during dasha periods.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* PAGE 5: LOCKED 24-PAGE VAULT */}
                {previewPageIndex === 4 && (
                  <div className="space-y-3 my-auto text-center">
                    <div className="w-12 h-12 rounded-full bg-[#FAF0D7] border border-[#c8a030]/60 flex items-center justify-center text-xl mx-auto shadow-inner">
                      🔒
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#a07820] mb-0.5">
                        ✦ OFFICIAL MASTER DOSSIER LOCKED ✦
                      </div>
                      <h4 className="font-serif text-xl font-bold text-[#1A1A1A]">
                        Unlock Complete Personalized Certified Dossier
                      </h4>
                      <p className="text-xs text-[#6B635B] max-w-lg mx-auto mt-1">
                        You have previewed the foundational 4 pages computed for <strong>{customerName || "Sacred Seeker"}</strong>. The current PDF includes the following additional sections:
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#4A4238] bg-[#FAF7F0] p-3 rounded-xl border border-[#E0D7C6] text-left">
                      <span>Detected Vedic yogas</span>
                      <span>Report theme overview</span>
                      <span>Twelve-house overview</span>
                      <span>Quarterly timing overview</span>
                      <span>Traditional remedies and guidance</span>
                    </div>
                  </div>
                )}

                {/* Flipbook Page Navigation Bar */}
                <div className="border-t border-[#E7DFD5] pt-3 mt-3 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={previewPageIndex === 0}
                    onClick={() => setPreviewPageIndex((p) => Math.max(0, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-[#E7DFD5] text-[#4A4238] hover:bg-[#FAF7F2] disabled:opacity-40 transition-colors font-medium flex items-center gap-1"
                  >
                    <span>←</span>
                    <span>Previous</span>
                  </button>

                  <span className="text-[11px] font-semibold text-[#8C6508]">
                    Viewing Page {previewPageIndex + 1} of 5
                  </span>

                  <button
                    type="button"
                    disabled={previewPageIndex === 4}
                    onClick={() => setPreviewPageIndex((p) => Math.min(4, p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-[#c8a030] text-[#1A1A1A] hover:bg-[#a07820] disabled:opacity-40 transition-colors font-bold flex items-center gap-1 shadow-xs"
                  >
                    <span>Next</span>
                    <span>→</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons in Modal */}
              <div className="space-y-2.5">
                <RazorpayCheckoutButton
                  amount={previewModalReport.paise}
                  currency="INR"
                  notes={{ product_type: "report", report_id: previewModalReport.id }}
                  name="AstroLife"
                  description={`${previewModalReport.title} • ${previewModalReport.price}`}
                  buttonText={`Unlock Full Personalized Official Dossier · ${previewModalReport.price}`}
                  onBeforeCheckout={requireCustomerContact}
                  prefill={{
                    name: customerName,
                    email: customerEmail,
                    contact: customerPhone,
                  }}
                  onSuccess={(data) => {
                    setPreviewModalReport(null);
                    handlePurchaseSuccess(previewModalReport, data);
                  }}
                />

                <button
                  type="button"
                  disabled={sampleLoadingId === previewModalReport.id}
                  onClick={() => handlePreviewSample(previewModalReport)}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#c8a030]/50 text-[#a07820] bg-white hover:bg-[#FAF7F2] text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  {sampleLoadingId === previewModalReport.id ? (
                    <>
                      <span className="animate-spin text-xs">⟳</span>
                      <span>Compiling Watermarked Sample PDF...</span>
                    </>
                  ) : (
                    <>
                      <span>📥</span>
                      <span>Download Full Personalized Sample PDF (Watermarked Free)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => handleOpenHtmlPrintPreview(previewModalReport, true)}
                  className="w-full py-2 px-4 rounded-xl border border-[#1A1A1A]/15 text-[#4A4238] bg-[#FAF7F2] hover:bg-[#F3ECE0] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>✦</span>
                  <span>Preview 24-Page Interactive Dossier &amp; Print PDF</span>
                </button>
              </div>

              <div className="text-center mt-3">
                <button
                  type="button"
                  onClick={() => setPreviewModalReport(null)}
                  className="text-xs text-[#6B635B] hover:text-[#1A1A1A] underline transition-colors"
                >
                  Back to Store
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Floating Quick-Conversion Assurance Pill (Desktop/Mobile) */}
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-2xl bg-white/95 backdrop-blur-md border-2 border-[#c8a030]/50 rounded-2xl p-2.5 sm:p-3 shadow-[0_12px_36px_rgba(200,160,48,0.25)] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#FAF0D7] border border-[#c8a030]/60 flex items-center justify-center text-sm shrink-0">
              ✦
            </span>
            <div className="leading-tight">
              <div className="font-bold text-[#1A1A1A] text-[11px] sm:text-xs">
                Official Personalized Parashari Dossiers
              </div>
              <div className="text-[9.5px] text-[#6B635B]">
                Moshier Ephemeris 0.01° • Instant Vector PDF • Starting at ₹499
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const pkg = packageReports[0];
                setPreviewPageIndex(0);
                setPreviewModalReport(pkg);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#c8a030]/60 text-[#a07820] bg-white hover:bg-[#FAF7F2] font-semibold text-[11px] whitespace-nowrap transition-colors shadow-xs"
            >
              📖 Preview Sample
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("master");
                window.scrollTo({ top: 380, behavior: "smooth" });
              }}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#c8a030] to-[#a07820] text-white font-bold text-[11px] whitespace-nowrap shadow-sm hover:shadow-md transition-all"
            >
              Explore 8 Dossiers →
            </button>
          </div>
        </div>
      </main>

      {/* Sacred Footer */}
      <footer className="border-t border-[#c8a030]/20 bg-[#FAF7F2] py-6 text-center text-xs text-[#6B635B]">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[#a07820] font-serif">
            <span>✦</span>
            <span>AstroLife • Precision Vedic Astrology Reports Store</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <Link href="/privacy" className="hover:text-[#1A1A1A] transition-colors">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-[#1A1A1A] transition-colors">
              Terms of Service
            </Link>
            <span>•</span>
            <Link href="/refund" className="hover:text-[#1A1A1A] transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
