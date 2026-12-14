"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import NorthIndianChart, { type PlanetData as ChartPlanetData } from "@/components/north-indian-chart";

type DataConfidence = "Exact" | "Geocoded" | "Approximate" | "Unknown";
type ViewMode = "globe" | "cosmos";
type EventTypeFilter = "" | "marriage" | "career" | "award" | "death";

interface LifeEvent {
  type: "marriage" | "career" | "award" | "death";
  date: string;
  label: string;
  researchIssues?: string[];
}

interface Cluster {
  key: string;
  lat: number;
  lon: number;
  city: string;
  country: string;
  count: number;
  exactCount: number;
  eventCount: number;
  confidence: DataConfidence;
}

interface CategoryNode {
  category: string;
  count: number;
  exactCount: number;
  eventCount: number;
}

interface PatternSig {
  key: string;
  kind: "Lagna" | "Moon Rashi" | "Nakshatra" | "D1 Planet" | "D9 Navamsha";
  label: string;
  count: number;
  pct: number;
  baselinePct: number;
  lift: number;
}

interface TopSignatures {
  lagnas: PatternSig[];
  moonRashis: PatternSig[];
  nakshatras: PatternSig[];
  planets: PatternSig[];
}

interface VisualPerson {
  id: number;
  name: string;
  country: string;
  category: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  latitude: number | null;
  longitude: number | null;
  tz: number | null;
  roddenRating: string;
  confidence: DataConfidence;
  eventCount: number;
  lifeEvents: LifeEvent[];
  lagna?: string;
  moonSign?: string;
  moonNakshatra?: string;
}

interface Stats {
  total: number;
  exact: number;
  geocoded: number;
  approximate: number;
  unknown: number;
  withEvents: number;
}

interface KBAnswer {
  question: string;
  answer: string;
}

const CONFIDENCE_COLORS: Record<DataConfidence, string> = {
  Exact: "#10b981",
  Geocoded: "#D4AF37",
  Approximate: "#94a3b8",
  Unknown: "#64748b",
};

const EVENT_TABS: { id: EventTypeFilter; label: string; emoji: string; accent: string }[] = [
  { id: "", label: "All Verified", emoji: "🌍", accent: "#B8860B" },
  { id: "marriage", label: "Marriage", emoji: "💍", accent: "#C9555F" },
  { id: "career", label: "Career", emoji: "🏛️", accent: "#2563eb" },
  { id: "award", label: "Awards", emoji: "🏆", accent: "#D97706" },
  { id: "death", label: "Longevity", emoji: "🕯️", accent: "#6B635B" },
];

const EVENT_BADGE_CLASS: Record<LifeEvent["type"], string> = {
  marriage: "bg-[#C9555F]/10 text-[#C9555F] border-[#C9555F]/30",
  career: "bg-blue-600/10 text-blue-700 border-blue-600/30",
  award: "bg-[#D97706]/10 text-[#B45309] border-[#D97706]/30",
  death: "bg-[#6B635B]/10 text-[#3D3834] border-[#6B635B]/30",
};

const STARTER_PILLS = [
  "What is Lagna in Vedic Astrology?",
  "What is Atmakaraka in Jaimini?",
  "What is Nakshatra?",
  "What is Navamsha D9?",
];

interface SearchCondition {
  type: "lagna_sign" | "planet_house" | "planet_sign" | "moon_nakshatra" | "conjunction" | "vargottama" | "aspect";
  planet?: number;
  planetB?: number;
  house?: number;
  sign?: number;
  nakshatra?: string;
  ref?: "Lagna" | "Moon";
  varga?: "D1" | "D9";
}

const VEDIC_RASHIS = [
  "Mesha (Aries)",
  "Vrishabha (Taurus)",
  "Mithuna (Gemini)",
  "Karka (Cancer)",
  "Simha (Leo)",
  "Kanya (Virgo)",
  "Tula (Libra)",
  "Vrishchika (Scorpio)",
  "Dhanu (Sagittarius)",
  "Makara (Capricorn)",
  "Kumbha (Aquarius)",
  "Meena (Pisces)",
];

const PLANET_OPTIONS = [
  "Sun (Surya)",
  "Moon (Chandra)",
  "Mercury (Budha)",
  "Venus (Shukra)",
  "Mars (Mangal)",
  "Jupiter (Guru)",
  "Saturn (Shani)",
  "Rahu",
  "Ketu",
];

const NAKSHATRA_OPTIONS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
  "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta",
  "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
  "Uttara Ashadha", "Shravana", "Dhanishtha", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati",
];

const EXAMPLE_COMBINATIONS: { label: string; conditions: SearchCondition[] }[] = [
  {
    label: "Kanya (Virgo) Lagna",
    conditions: [{ type: "lagna_sign", sign: 5 }],
  },
  {
    label: "Saturn + Ketu in 7th House (D1)",
    conditions: [
      { type: "planet_house", planet: 6, house: 7, ref: "Lagna" },
      { type: "planet_house", planet: 8, house: 7, ref: "Lagna" },
    ],
  },
  {
    label: "Gajakesari (Moon + Jupiter Conjunction)",
    conditions: [{ type: "conjunction", planet: 1, planetB: 5, varga: "D1" }],
  },
  {
    label: "Venus in 7th House (D1) + Marriage Events",
    conditions: [{ type: "planet_house", planet: 3, house: 7, ref: "Lagna" }],
  },
  {
    label: "Rohini Moon Nakshatra",
    conditions: [{ type: "moon_nakshatra", nakshatra: "Rohini" }],
  },
  {
    label: "Vargottama Jupiter",
    conditions: [{ type: "vargottama", planet: 5 }],
  },
];

const VedicCosmos = dynamic(() => import('@/components/cosmos/VedicCosmos'), { ssr: false });

export default function AstroBankVisualizePage() {
  const [workbench, setWorkbench] = useState(false);
  if (!workbench) return <VedicCosmos onResearch={() => setWorkbench(true)} />;
  return <><button className="m-4 rounded-xl border px-4 py-2" onClick={() => setWorkbench(false)}>← Vedic Cosmos 3D</button><AstroBankResearchWorkbench /></>;
}

function AstroBankResearchWorkbench() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("globe");
  const [worldRings, setWorldRings] = useState<[number, number][][]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [eventTypeCounts, setEventTypeCounts] = useState<Record<LifeEvent["type"], number>>({
    marriage: 0,
    career: 0,
    award: 0,
    death: 0,
  });
  const [topSignatures, setTopSignatures] = useState<TopSignatures>({
    lagnas: [],
    moonRashis: [],
    nakshatras: [],
    planets: [],
  });
  const [indexedGroupCount, setIndexedGroupCount] = useState(0);
  const [baselineIndexedCount, setBaselineIndexedCount] = useState(0);
  const [people, setPeople] = useState<VisualPerson[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [confidence, setConfidence] = useState<string>("");
  const [eventType, setEventType] = useState<EventTypeFilter>("");
  const [activePattern, setActivePattern] = useState<string>("");
  const [conditions, setConditions] = useState<SearchCondition[]>([]);
  const [matchMode, setMatchMode] = useState<"all" | "any">("all");
  const [visibleLayers, setVisibleLayers] = useState<Record<DataConfidence, boolean>>({
    Exact: true,
    Geocoded: true,
    Approximate: true,
    Unknown: false,
  });

  const [selectedCluster, setSelectedCluster] = useState<Cluster | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<VisualPerson | null>(null);
  const [drawerTab, setDrawerTab] = useState<"charts" | "standsOut">("charts");
  const [decades, setDecades] = useState<{ decade: number; count: number }[]>([]);
  const [yearRange, setYearRange] = useState<{ from: number; to: number }>({ from: 1850, to: 2020 });
  const [yearFilterEnabled, setYearFilterEnabled] = useState(false);

  // Inline Kundli + Dasha-at-Event Inspector
  const [inspectedChart, setInspectedChart] = useState<{
    lagnaNum: number;
    lagnaRashi: string;
    planets: Record<string, ChartPlanetData>;
    enrichedEvents: Array<LifeEvent & { vimshottari: string; yogini: string }>;
  } | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  // Floating hover tooltip on 3D canvas
  const [hoverTip, setHoverTip] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
  } | null>(null);

  // Camera
  const [rotLon, setRotLon] = useState(78);
  const [rotLat, setRotLat] = useState(22);
  const [zoom, setZoom] = useState(1.04);
  const [autoRotate, setAutoRotate] = useState(true);
  const dragRef = useRef<{ active: boolean; x: number; y: number; moved: boolean }>({
    active: false,
    x: 0,
    y: 0,
    moved: false,
  });

  // Ask Shastric KB
  const [askInput, setAskInput] = useState("");
  const [kbAnswers, setKbAnswers] = useState<KBAnswer[]>([]);
  const [kbLoading, setKbLoading] = useState(false);

  const geoLoadedRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (confidence) params.set("confidence", confidence);
        if (eventType) params.set("eventType", eventType);
        if (activePattern) params.set("pattern", activePattern);
        if (conditions.length > 0) {
          params.set("conditions", JSON.stringify(conditions));
          params.set("matchMode", matchMode);
        }
        if (yearFilterEnabled) {
          params.set("yearFrom", String(yearRange.from));
          params.set("yearTo", String(yearRange.to));
        }
        if (!geoLoadedRef.current) params.set("includeGeo", "1");

        const res = await fetch(`/api/astro-bank/visualize?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (Array.isArray(data.worldRings) && data.worldRings.length > 0 && !geoLoadedRef.current) {
          setWorldRings(data.worldRings);
          geoLoadedRef.current = true;
        }
        setClusters(data.clusters || []);
        setCategories(data.categories || []);
        setDecades(data.decades || []);
        if (data.eventTypeCounts) setEventTypeCounts(data.eventTypeCounts);
        if (data.topSignatures) setTopSignatures(data.topSignatures);
        setIndexedGroupCount(data.indexedGroupCount || 0);
        setBaselineIndexedCount(data.baselineIndexedCount || 0);
        setPeople(data.people || []);
        setStats(data.stats || null);
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.error(err);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, confidence, eventType, activePattern, conditions, matchMode, yearFilterEnabled, yearRange]);

  // Fetch inline North Indian Kundli + Dasha-at-Event when a person is selected
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
    setInspectedChart(null);
    if (!selectedPerson) { setInspectLoading(false); return; }
    setInspectLoading(true);
    fetch(`/api/astro-bank/visualize?inspectId=${selectedPerson.id}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (!controller.signal.aborted && !d.error) setInspectedChart(d);
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setInspectLoading(false); });
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [selectedPerson]);

  // Smooth Auto-Orbit
  useEffect(() => {
    if (!autoRotate) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragRef.current.active) {
        setRotLon((l) => (l + dt * 7) % 360);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoRotate]);

  // Project 3D Sphere Coordinates helper
  const projectPoint = useMemo(() => {
    const rad = Math.PI / 180;
    const lam0 = rotLon * rad;
    const phi0 = rotLat * rad;
    const sinPhi0 = Math.sin(phi0);
    const cosPhi0 = Math.cos(phi0);

    return (lat: number, lon: number) => {
      const phi = lat * rad;
      const lam = lon * rad;
      const dLam = lam - lam0;
      const cosC = sinPhi0 * Math.sin(phi) + cosPhi0 * Math.cos(phi) * Math.cos(dLam);
      const x = Math.cos(phi) * Math.sin(dLam);
      const y = cosPhi0 * Math.sin(phi) - sinPhi0 * Math.cos(phi) * Math.cos(dLam);
      return { nx: x, ny: -y, cosC };
    };
  }, [rotLon, rotLat]);

  const projectedGlobe = useMemo(() => {
    return clusters
      .filter((c) => visibleLayers[c.confidence])
      .map((c) => {
        const p = projectPoint(c.lat, c.lon);
        if (p.cosC < 0) return null;
        return { cluster: c, ...p };
      })
      .filter(Boolean) as { cluster: Cluster; nx: number; ny: number; cosC: number }[];
  }, [clusters, projectPoint, visibleLayers]);

  // 3D Pattern Strings Cosmos Layout (Interactive Vedic Constellation)
  const cosmosGraph = useMemo(() => {
    const rad = Math.PI / 180;
    const yaw = rotLon * rad;
    const pitch = rotLat * rad;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const rot3D = (x: number, y: number, z: number) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;
      return { x: x1, y: y2, z: z2 };
    };

    interface CosmosNode {
      id: string;
      label: string;
      sublabel: string;
      kind: "hub" | "lagna" | "moon" | "nak" | "planet";
      patternKey?: string;
      eventId?: EventTypeFilter;
      color: string;
      x: number;
      y: number;
      z: number;
      parentIdx?: number;
    }

    const nodes: CosmosNode[] = [];

    // Ring 0: Event Hubs (Inner orbit)
    const hubs: { id: EventTypeFilter; label: string; color: string }[] = [
      { id: "marriage", label: "💍 Marriage", color: "#F472B6" },
      { id: "career", label: "🏛️ Career", color: "#60A5FA" },
      { id: "award", label: "🏆 Awards", color: "#FBBF24" },
      { id: "death", label: "🕯️ Longevity", color: "#CBD5E1" },
    ];

    hubs.forEach((h, i) => {
      const a = (i / hubs.length) * Math.PI * 2 + 0.4;
      const p = rot3D(Math.cos(a) * 0.36, Math.sin(a * 2) * 0.14, Math.sin(a) * 0.36);
      nodes.push({
        id: `hub-${h.id}`,
        label: h.label,
        sublabel: `${(eventTypeCounts[h.id as LifeEvent["type"]] || 0).toLocaleString()} events`,
        kind: "hub",
        eventId: h.id,
        color: h.color,
        ...p,
      });
    });

    // Ring 1: Common Lagnas & Moon Rashis (Mid-shell)
    const sigItems: { sig: PatternSig; kind: CosmosNode["kind"]; color: string; r: number }[] = [
      ...topSignatures.lagnas.slice(0, 5).map((s) => ({ sig: s, kind: "lagna" as const, color: "#D4AF37", r: 0.68 })),
      ...topSignatures.moonRashis.slice(0, 4).map((s) => ({ sig: s, kind: "moon" as const, color: "#34D399", r: 0.72 })),
      ...topSignatures.nakshatras.slice(0, 4).map((s) => ({ sig: s, kind: "nak" as const, color: "#A78BFA", r: 0.82 })),
      ...topSignatures.planets.slice(0, 9).map((s) => ({ sig: s, kind: "planet" as const, color: "#FB923C", r: 0.94 })),
    ];

    const golden = Math.PI * (3 - Math.sqrt(5));
    const n = Math.max(1, sigItems.length);
    sigItems.forEach((item, i) => {
      const y = 1 - (i / Math.max(1, n - 1)) * 2;
      const radXY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const p = rot3D(Math.cos(theta) * radXY * item.r, y * item.r * 0.85, Math.sin(theta) * radXY * item.r);
      const activeHubIdx = eventType ? hubs.findIndex((h) => h.id === eventType) : i % hubs.length;
      nodes.push({
        id: item.sig.key,
        label: item.sig.label,
        sublabel: `${item.sig.pct}% (${item.sig.lift}x)`,
        kind: item.kind,
        patternKey: item.sig.key,
        color: item.color,
        parentIdx: activeHubIdx >= 0 ? activeHubIdx : 0,
        ...p,
      });
    });

    return nodes.sort((a, b) => a.z - b.z);
  }, [topSignatures, eventTypeCounts, eventType, rotLon, rotLat]);

  // Draw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.41 * zoom;

    ctx.clearRect(0, 0, width, height);

    if (viewMode === "globe") {
      // Cosmic golden atmosphere halo
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.15);
      halo.addColorStop(0, "rgba(212, 175, 55, 0.22)");
      halo.addColorStop(1, "rgba(18, 14, 10, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Deep ocean sphere
      const oceanGrad = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.1,
        cx,
        cy,
        radius,
      );
      oceanGrad.addColorStop(0, "#172636");
      oceanGrad.addColorStop(0.65, "#0D1724");
      oceanGrad.addColorStop(1, "#060B12");

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = oceanGrad;
      ctx.fill();

      // Clip interior of Earth sphere for continents & graticules
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Subtle latitude / longitude graticules
      ctx.strokeStyle = "rgba(212, 175, 55, 0.08)";
      ctx.lineWidth = 0.8;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 10) {
          const p = projectPoint(lat, lon);
          if (p.cosC >= 0) {
            const px = cx + p.nx * radius;
            const py = cy + p.ny * radius;
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else ctx.lineTo(px, py);
          } else started = false;
        }
        ctx.stroke();
      }
      for (let lon = -150; lon <= 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -85; lat <= 85; lat += 8) {
          const p = projectPoint(lat, lon);
          if (p.cosC >= 0) {
            const px = cx + p.nx * radius;
            const py = cy + p.ny * radius;
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else ctx.lineTo(px, py);
          } else started = false;
        }
        ctx.stroke();
      }

      // Draw Real Continents & Country Outlines from worldCountries.geo.json
      ctx.fillStyle = "#264638";
      ctx.strokeStyle = "rgba(212, 175, 55, 0.68)";
      ctx.lineWidth = 1.1;

      for (const ring of worldRings) {
        let visibleCount = 0;
        ctx.beginPath();
        let drawing = false;
        let prevX = 0;
        let prevY = 0;
        for (let i = 0; i < ring.length; i++) {
          const [lon, lat] = ring[i];
          const p = projectPoint(lat, lon);
          if (p.cosC >= -0.05) {
            visibleCount++;
            const px = cx + p.nx * radius;
            const py = cy + p.ny * radius;
            if (!drawing || Math.hypot(px - prevX, py - prevY) > radius * 0.45) {
              ctx.moveTo(px, py);
              drawing = true;
            } else {
              ctx.lineTo(px, py);
            }
            prevX = px;
            prevY = py;
          } else {
            drawing = false;
          }
        }
        if (visibleCount >= 3) {
          ctx.fill();
          ctx.stroke();
        }
      }

      // Great-circle luminous golden strings connecting top clusters on the visible hemisphere
      const topPts = projectedGlobe.slice(0, 14);
      if (topPts.length > 1) {
        const anchor = topPts[0];
        const ax = cx + anchor.nx * radius;
        const ay = cy + anchor.ny * radius;
        for (let i = 1; i < topPts.length; i++) {
          const target = topPts[i];
          const tx = cx + target.nx * radius;
          const ty = cy + target.ny * radius;
          const midX = (ax + tx) / 2;
          const midY = (ay + ty) / 2;
          // Curve arc outward from sphere center
          const dx = midX - cx;
          const dy = midY - cy;
          const ctrlX = cx + dx * 1.28;
          const ctrlY = cy + dy * 1.28;

          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tx, ty);
          ctx.strokeStyle = eventType === "marriage" ? "rgba(244, 114, 182, 0.35)" : "rgba(212, 175, 55, 0.28)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Plot City Clusters
      for (const pt of projectedGlobe) {
        const px = cx + pt.nx * radius;
        const py = cy + pt.ny * radius;
        const size = Math.min(9.5, 2 + Math.log2(pt.cluster.count + 1) * 1.35);
        const color = CONFIDENCE_COLORS[pt.cluster.confidence];
        const isSelected = selectedCluster?.key === pt.cluster.key;

        if (pt.cluster.eventCount > 0) {
          ctx.beginPath();
          ctx.arc(px, py, size + 3, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(px, py, isSelected ? size + 2.5 : size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.4 + 0.6 * pt.cosC;
        ctx.fill();
        ctx.globalAlpha = 1;

        if (isSelected) {
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      ctx.restore();

      // Outer golden rim
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(212, 175, 55, 0.5)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      // 3D Pattern Strings Cosmos View (UpaSārathi-style multi-layered luminous curved strings)
      const activeTitle = eventType ? EVENT_TABS.find((t) => t.id === eventType)?.label || "Cosmos" : "AstroLife Core";

      // Ambient gold nebula behind core
      const nebula = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.85);
      nebula.addColorStop(0, "rgba(212, 175, 55, 0.22)");
      nebula.addColorStop(0.45, "rgba(184, 134, 11, 0.06)");
      nebula.addColorStop(1, "rgba(18, 14, 10, 0)");
      ctx.fillStyle = nebula;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2);
      ctx.fill();

      // Lookup node screen coords
      const nodeById = new Map(cosmosGraph.map((n) => [n.id, n]));
      const hubsList = cosmosGraph.filter((n) => n.kind === "hub");

      // Draw luminous curved Bezier strings (Core -> Hubs -> Pattern Signatures)
      for (const node of cosmosGraph) {
        const px = cx + node.x * radius;
        const py = cy + node.y * radius;
        const depthAlpha = 0.16 + 0.48 * ((node.z + 1) / 2);

        if (node.kind === "hub") {
          // Core to Event Hub luminous curve
          const ctrlX = (cx + px) / 2 + (py - cy) * 0.18;
          const ctrlY = (cy + py) / 2 - (px - cx) * 0.18;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, px, py);
          ctx.strokeStyle = node.color;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else {
          // Hub (or Core) to Pattern Signature luminous string
          const hubNode = hubsList[node.parentIdx ?? 0];
          const sx = hubNode ? cx + hubNode.x * radius : cx;
          const sy = hubNode ? cy + hubNode.y * radius : cy;
          const ctrlX = (sx + px) / 2 - (py - sy) * 0.22;
          const ctrlY = (sy + py) / 2 + (px - sx) * 0.22;

          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(ctrlX, ctrlY, px, py);
          ctx.strokeStyle = node.color;
          ctx.globalAlpha = activePattern === node.patternKey ? 0.9 : depthAlpha * 0.55;
          ctx.lineWidth = activePattern === node.patternKey ? 2.2 : 0.95;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // Inter-signature harmony strings between same-kind nodes
      const lagnaNodes = cosmosGraph.filter((n) => n.kind === "lagna");
      for (let i = 0; i < lagnaNodes.length - 1; i++) {
        const a = lagnaNodes[i];
        const b = lagnaNodes[i + 1];
        ctx.beginPath();
        ctx.moveTo(cx + a.x * radius, cy + a.y * radius);
        ctx.quadraticCurveTo(cx, cy, cx + b.x * radius, cy + b.y * radius);
        ctx.strokeStyle = "rgba(212, 175, 55, 0.18)";
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }

      // Draw Cosmos Nodes
      for (const node of cosmosGraph) {
        const px = cx + node.x * radius;
        const py = cy + node.y * radius;
        const depth = (node.z + 1.2) / 2.2;
        const isActive =
          (node.eventId && node.eventId === eventType) ||
          (node.patternKey && node.patternKey === activePattern);
        const r = (node.kind === "hub" ? 9 : 6) * (0.7 + 0.45 * depth) + (isActive ? 3 : 0);

        // Node glow
        ctx.beginPath();
        ctx.arc(px, py, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.globalAlpha = isActive ? 0.35 : 0.12 * depth;
        ctx.fill();

        // Node dot
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.globalAlpha = 0.45 + 0.55 * depth;
        ctx.fill();
        ctx.globalAlpha = 1;

        if (isActive) {
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Crisp label
        if (node.kind === "hub" || depth > 0.48 || isActive) {
          ctx.font = node.kind === "hub" ? "600 11px Inter, sans-serif" : "500 10px Inter, sans-serif";
          ctx.fillStyle = isActive ? "#FFFFFF" : `rgba(250, 247, 242, ${0.45 + 0.55 * depth})`;
          ctx.fillText(node.label, px + r + 6, py + 2);
          ctx.font = "10px monospace";
          ctx.fillStyle = `rgba(212, 175, 55, ${0.45 + 0.5 * depth})`;
          ctx.fillText(node.sublabel, px + r + 6, py + 13);
        }
      }

      // Central Core Star
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fillStyle = "#D4AF37";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillStyle = "#FAF7F2";
      ctx.textAlign = "center";
      ctx.fillText(activeTitle, cx, cy - 17);
      ctx.textAlign = "left";

      void nodeById;
    }
  }, [viewMode, worldRings, projectedGlobe, cosmosGraph, projectPoint, zoom, selectedCluster, eventType, activePattern]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragRef.current.moved) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const radius = Math.min(rect.width, rect.height) * 0.41 * zoom;

    if (viewMode === "globe") {
      let best: Cluster | null = null;
      let bestDist = 18;
      for (const pt of projectedGlobe) {
        const px = cx + pt.nx * radius;
        const py = cy + pt.ny * radius;
        const d = Math.hypot(px - clickX, py - clickY);
        if (d < bestDist) {
          bestDist = d;
          best = pt.cluster;
        }
      }
      if (best) {
        setSelectedCluster(best);
        setSelectedPerson(null);
        setSearch(best.city.split(",")[0]);
      }
    } else {
      let bestNode: (typeof cosmosGraph)[number] | null = null;
      let bestDist = 24;
      for (const node of cosmosGraph) {
        const px = cx + node.x * radius;
        const py = cy + node.y * radius;
        const d = Math.hypot(px - clickX, py - clickY);
        if (d < bestDist) {
          bestDist = d;
          bestNode = node;
        }
      }
      if (bestNode) {
        if (bestNode.eventId) {
          setEventType((prev) => (prev === bestNode!.eventId ? "" : bestNode!.eventId!));
          setActivePattern("");
        } else if (bestNode.patternKey) {
          setActivePattern((prev) => (prev === bestNode!.patternKey ? "" : bestNode!.patternKey!));
        }
      }
    }
  };

  const resetAll = () => {
    setSearch("");
    setConfidence("");
    setEventType("");
    setActivePattern("");
    setConditions([]);
    setYearFilterEnabled(false);
    setYearRange({ from: 1850, to: 2020 });
    setSelectedCluster(null);
    setSelectedPerson(null);
    setRotLon(78);
    setRotLat(22);
    setZoom(1.04);
  };

  const addCondition = () => {
    setConditions((prev) => [...prev, { type: "lagna_sign", sign: 5 }]);
  };

  const updateCondition = (idx: number, patch: Partial<SearchCondition>) => {
    setConditions((prev) =>
      prev.map((c, i) => {
        if (i !== idx) return c;
        const next = { ...c, ...patch };
        if (patch.type && patch.type !== c.type) {
          if (patch.type === "lagna_sign") return { type: "lagna_sign", sign: 5 };
          if (patch.type === "planet_house") return { type: "planet_house", planet: 6, house: 7, ref: "Lagna" };
          if (patch.type === "planet_sign") return { type: "planet_sign", planet: 3, sign: 5, varga: "D1" };
          if (patch.type === "moon_nakshatra") return { type: "moon_nakshatra", nakshatra: "Rohini" };
          if (patch.type === "conjunction") return { type: "conjunction", planet: 1, planetB: 5, varga: "D1" };
          if (patch.type === "aspect") return { type: "aspect", planet: 5, house: 7, ref: "Lagna" };
          if (patch.type === "vargottama") return { type: "vargottama", planet: 5 };
        }
        return next;
      }),
    );
  };

  const removeCondition = (idx: number) => {
    setConditions((prev) => prev.filter((_, i) => i !== idx));
  };

  const runAskQuery = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setAskInput(trimmed);
    setKbLoading(true);
    try {
      const res = await fetch(`/api/astro-bank/visualize?kbQuery=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      setKbAnswers(data.kbAnswers || []);
    } catch (err) {
      console.error(err);
    } finally {
      setKbLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1A1A] p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* AstroLife Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(184,134,11,0.22)] pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#B8860B]">
                AstroBank 3D Observatory
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FAF5EB] text-[#8C6508] border border-[rgba(184,134,11,0.3)]">
                {stats ? `${stats.total.toLocaleString()} Charts` : "Loading..."}
              </span>
            </div>
            <p className="text-xs text-[#6B635B] mt-1 font-medium">
              Drag to orbit · scroll to zoom · click any Earth city or Life Event to discover common Vedic Lagna, Rashi & Planet patterns.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#FAF5EB] p-1 border border-[rgba(184,134,11,0.28)]">
              <button
                onClick={() => setViewMode("globe")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === "globe"
                    ? "bg-[#B8860B] text-white shadow-xs"
                    : "text-[#6B635B] hover:text-[#1A1A1A]"
                }`}
              >
                🌍 Real 3D Earth
              </button>
              <button
                onClick={() => setViewMode("cosmos")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  viewMode === "cosmos"
                    ? "bg-[#B8860B] text-white shadow-xs"
                    : "text-[#6B635B] hover:text-[#1A1A1A]"
                }`}
              >
                ✨ 3D Pattern Strings
              </button>
            </div>
            <Link
              href="/dashboard/astro-bank"
              className="px-3 py-2 rounded-xl bg-white hover:bg-[#FAF5EB] text-xs font-semibold text-[#8C6508] border border-[rgba(184,134,11,0.3)]"
            >
              AstroBank List →
            </Link>
          </div>
        </div>

        {/* Interactive Life-Event Pattern Bar */}
        <div className="bg-white rounded-2xl border border-[rgba(184,134,11,0.25)] p-3.5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#8C6508] uppercase tracking-wider mr-1">
                ⚡ Click Life Event to Find Vedic Patterns:
              </span>
              {EVENT_TABS.map((tab) => {
                const active = eventType === tab.id;
                const count =
                  tab.id === ""
                    ? stats?.total ?? 0
                    : eventTypeCounts[tab.id as LifeEvent["type"]] ?? 0;
                return (
                  <button
                    key={tab.id || "all"}
                    onClick={() => {
                      setEventType(tab.id);
                      setActivePattern("");
                      if (tab.id !== "" && viewMode === "globe") {
                        // Keep current view or highlight strings
                      }
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                      active
                        ? "bg-[#B8860B] text-white border-[#B8860B] shadow-xs"
                        : "bg-[#FAF5EB] text-[#3D3834] border-[rgba(184,134,11,0.25)] hover:border-[#B8860B]"
                    }`}
                  >
                    <span>{tab.emoji}</span>
                    <span>{tab.label}</span>
                    <span className={`text-[10px] font-mono ${active ? "text-amber-100" : "text-[#8C6508]"}`}>
                      ({count.toLocaleString()})
                    </span>
                  </button>
                );
              })}
            </div>

            {activePattern && (
              <button
                onClick={() => setActivePattern("")}
                className="text-xs px-2.5 py-1 rounded-full bg-[#C9555F]/10 text-[#C9555F] border border-[#C9555F]/30 font-semibold"
              >
                ✕ Clear Pattern Filter
              </button>
            )}
          </div>

          {/* Search & Camera Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search person, city, or category (e.g. India, Politician, Einstein)..."
              className="md:col-span-5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)] focus:border-[#B8860B] text-sm text-[#1A1A1A] placeholder-[#6B635B] outline-none"
            />
            <select
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
              className="md:col-span-3 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)] text-xs font-semibold text-[#1A1A1A]"
            >
              <option value="">All Confidence Levels</option>
              <option value="Exact">Exact (AA/A + Exact Birth Time)</option>
              <option value="Geocoded">Geocoded (Coordinates Verified)</option>
              <option value="Approximate">Approximate (Unverified)</option>
            </select>
            <div className="md:col-span-4 flex items-center gap-1.5 justify-end">
              <button
                onClick={() => setAutoRotate((r) => !r)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  autoRotate
                    ? "bg-[#B8860B]/15 text-[#8C6508] border-[#B8860B]"
                    : "bg-[#FAF5EB] text-[#6B635B] border-[rgba(184,134,11,0.25)]"
                }`}
              >
                {autoRotate ? "⏸ Pause Orbit" : "▶ Auto Orbit"}
              </button>
              <button
                onClick={resetAll}
                className="px-3 py-2 rounded-xl bg-[#FAF5EB] hover:bg-white text-xs font-semibold text-[#3D3834] border border-[rgba(184,134,11,0.25)]"
              >
                Reset
              </button>
              <button
                onClick={() => setZoom((z) => Math.max(0.65, +(z - 0.18).toFixed(2)))}
                className="px-2.5 py-2 rounded-xl bg-[#FAF5EB] hover:bg-white text-xs font-bold border border-[rgba(184,134,11,0.25)]"
              >
                −
              </button>
              <button
                onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.18).toFixed(2)))}
                className="px-2.5 py-2 rounded-xl bg-[#FAF5EB] hover:bg-white text-xs font-bold border border-[rgba(184,134,11,0.25)]"
              >
                +
              </button>
            </div>
          </div>

          {/* Custom Vedic Rule Builder (Astro Search) */}
          <div className="pt-2 border-t border-[rgba(184,134,11,0.18)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#8C6508] uppercase tracking-wider">
                  🔭 Custom Astro Search:
                </span>
                <select
                  value={matchMode}
                  onChange={(e) => setMatchMode(e.target.value as "all" | "any")}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF5EB] border border-[rgba(184,134,11,0.28)] text-xs font-semibold text-[#1A1A1A]"
                >
                  <option value="all">Match ALL conditions (AND)</option>
                  <option value="any">Match ANY condition (OR)</option>
                </select>
                <button
                  onClick={addCondition}
                  className="px-3 py-1 rounded-lg bg-[#B8860B] hover:bg-[#8C6508] text-white text-xs font-semibold transition"
                >
                  + Add Vedic Rule (Lagna / House / Rashi / Nakshatra)
                </button>
                {conditions.length > 0 && (
                  <button
                    onClick={() => setConditions([])}
                    className="px-2.5 py-1 rounded-lg bg-[#FAF5EB] text-[#C9555F] border border-[#C9555F]/30 text-xs font-semibold"
                  >
                    Clear Rules
                  </button>
                )}
              </div>

              <select
                value=""
                onChange={(e) => {
                  const chosen = EXAMPLE_COMBINATIONS.find((ex) => ex.label === e.target.value);
                  if (chosen) setConditions(chosen.conditions);
                }}
                className="px-3 py-1 rounded-lg bg-[#FAF7F2] border border-[rgba(184,134,11,0.28)] text-xs font-semibold text-[#8C6508]"
              >
                <option value="">✨ Load an example...</option>
                {EXAMPLE_COMBINATIONS.map((ex) => (
                  <option key={ex.label} value={ex.label}>
                    {ex.label}
                  </option>
                ))}
              </select>
            </div>

            {conditions.length > 0 && (
              <div className="space-y-2 pt-1">
                {conditions.map((cond, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)]"
                  >
                    <select
                      value={cond.type}
                      onChange={(e) =>
                        updateCondition(idx, { type: e.target.value as SearchCondition["type"] })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.3)] text-xs font-bold text-[#8C6508]"
                    >
                      <option value="lagna_sign">Lagna (Ascendant)</option>
                      <option value="planet_house">Planet in House</option>
                      <option value="planet_sign">Planet in Rashi (D1/D9)</option>
                      <option value="moon_nakshatra">Moon Nakshatra</option>
                      <option value="conjunction">Conjunction (Yuti)</option>
                      <option value="aspect">Aspect (Parashari Drishti)</option>
                      <option value="vargottama">Vargottama (D1 = D9)</option>
                    </select>

                    {cond.type === "lagna_sign" && (
                      <select
                        value={cond.sign ?? 5}
                        onChange={(e) => updateCondition(idx, { sign: parseInt(e.target.value, 10) })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                      >
                        {VEDIC_RASHIS.map((r, sIdx) => (
                          <option key={r} value={sIdx}>
                            {r}
                          </option>
                        ))}
                      </select>
                    )}

                    {(cond.type === "planet_house" || cond.type === "aspect") && (
                      <>
                        <select
                          value={cond.planet ?? 6}
                          onChange={(e) => updateCondition(idx, { planet: parseInt(e.target.value, 10) })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          {PLANET_OPTIONS.map((pl, pIdx) => (
                            <option key={pl} value={pIdx}>
                              {pl}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs text-[#6B635B] font-medium">
                          {cond.type === "aspect" ? "aspects house" : "in house"}
                        </span>
                        <select
                          value={cond.house ?? 7}
                          onChange={(e) => updateCondition(idx, { house: parseInt(e.target.value, 10) })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          {Array.from({ length: 12 }, (_, h) => h + 1).map((h) => (
                            <option key={h} value={h}>
                              {h}th House
                            </option>
                          ))}
                        </select>
                        <span className="text-xs text-[#6B635B] font-medium">from</span>
                        <select
                          value={cond.ref ?? "Lagna"}
                          onChange={(e) => updateCondition(idx, { ref: e.target.value as "Lagna" | "Moon" })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          <option value="Lagna">Lagna (D1)</option>
                          <option value="Moon">Chandra (Moon)</option>
                        </select>
                      </>
                    )}

                    {cond.type === "planet_sign" && (
                      <>
                        <select
                          value={cond.planet ?? 3}
                          onChange={(e) => updateCondition(idx, { planet: parseInt(e.target.value, 10) })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          {PLANET_OPTIONS.map((pl, pIdx) => (
                            <option key={pl} value={pIdx}>
                              {pl}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs text-[#6B635B] font-medium">in Rashi</span>
                        <select
                          value={cond.sign ?? 5}
                          onChange={(e) => updateCondition(idx, { sign: parseInt(e.target.value, 10) })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          {VEDIC_RASHIS.map((r, sIdx) => (
                            <option key={r} value={sIdx}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <select
                          value={cond.varga ?? "D1"}
                          onChange={(e) => updateCondition(idx, { varga: e.target.value as "D1" | "D9" })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          <option value="D1">D1 Rasi</option>
                          <option value="D9">D9 Navamsha</option>
                        </select>
                      </>
                    )}

                    {cond.type === "moon_nakshatra" && (
                      <select
                        value={cond.nakshatra ?? "Rohini"}
                        onChange={(e) => updateCondition(idx, { nakshatra: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                      >
                        {NAKSHATRA_OPTIONS.map((nak) => (
                          <option key={nak} value={nak}>
                            {nak}
                          </option>
                        ))}
                      </select>
                    )}

                    {cond.type === "conjunction" && (
                      <>
                        <select
                          value={cond.planet ?? 1}
                          onChange={(e) => updateCondition(idx, { planet: parseInt(e.target.value, 10) })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          {PLANET_OPTIONS.map((pl, pIdx) => (
                            <option key={pl} value={pIdx}>
                              {pl}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs font-bold text-[#8C6508]">+</span>
                        <select
                          value={cond.planetB ?? 5}
                          onChange={(e) => updateCondition(idx, { planetB: parseInt(e.target.value, 10) })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          {PLANET_OPTIONS.map((pl, pIdx) => (
                            <option key={pl} value={pIdx}>
                              {pl}
                            </option>
                          ))}
                        </select>
                        <select
                          value={cond.varga ?? "D1"}
                          onChange={(e) => updateCondition(idx, { varga: e.target.value as "D1" | "D9" })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                        >
                          <option value="D1">D1 Rasi</option>
                          <option value="D9">D9 Navamsha</option>
                        </select>
                      </>
                    )}

                    {cond.type === "vargottama" && (
                      <select
                        value={cond.planet ?? 5}
                        onChange={(e) => updateCondition(idx, { planet: parseInt(e.target.value, 10) })}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[rgba(184,134,11,0.25)] text-xs font-semibold"
                      >
                        {PLANET_OPTIONS.map((pl, pIdx) => (
                          <option key={pl} value={pIdx}>
                            {pl}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      onClick={() => removeCondition(idx)}
                      className="ml-auto px-2 py-1 text-xs font-bold text-[#C9555F] hover:bg-[#C9555F]/10 rounded-lg"
                      title="Remove rule"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                <div className="text-xs font-semibold text-[#0f6b36]">
                  ✦ {indexedGroupCount.toLocaleString()} indexed charts match ({baselineIndexedCount ? ((indexedGroupCount / baselineIndexedCount) * 100).toFixed(1) : '0'}% of indexed AstroBank)
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Workspace: 3D Viewport + Pattern & Profile Drawer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 3D Celestial Canvas */}
          <div className="lg:col-span-7 relative rounded-2xl border-2 border-[rgba(184,134,11,0.35)] bg-gradient-to-b from-[#110D08] via-[#131822] to-[#0A0D12] overflow-hidden h-[540px] shadow-md">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onWheel={(e) => {
                e.preventDefault();
                setZoom((z) => Math.max(0.65, Math.min(2.6, +(z + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2))));
              }}
              onMouseDown={(e) => {
                dragRef.current = { active: true, x: e.clientX, y: e.clientY, moved: false };
              }}
              onMouseMove={(e) => {
                if (dragRef.current.active) {
                  const dx = e.clientX - dragRef.current.x;
                  const dy = e.clientY - dragRef.current.y;
                  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
                  dragRef.current.x = e.clientX;
                  dragRef.current.y = e.clientY;
                  setRotLon((l) => l - dx * 0.35);
                  setRotLat((l) => Math.max(-80, Math.min(80, l + dy * 0.35)));
                  setHoverTip(null);
                  return;
                }
                const canvas = canvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                const mx = e.clientX - rect.left;
                const my = e.clientY - rect.top;
                const cx = rect.width / 2;
                const cy = rect.height / 2;
                const radius = Math.min(rect.width, rect.height) * 0.41 * zoom;

                if (viewMode === "globe") {
                  let best: Cluster | null = null;
                  let bestDist = 14;
                  for (const pt of projectedGlobe) {
                    const d = Math.hypot(cx + pt.nx * radius - mx, cy + pt.ny * radius - my);
                    if (d < bestDist) {
                      bestDist = d;
                      best = pt.cluster;
                    }
                  }
                  if (best) {
                    setHoverTip({
                      x: mx,
                      y: my,
                      title: best.city || best.country,
                      subtitle: `${best.count} charts · ${best.eventCount} events (${best.confidence})`,
                    });
                  } else {
                    setHoverTip(null);
                  }
                } else {
                  let bestNode: (typeof cosmosGraph)[number] | null = null;
                  let bestDist = 18;
                  for (const node of cosmosGraph) {
                    const d = Math.hypot(cx + node.x * radius - mx, cy + node.y * radius - my);
                    if (d < bestDist) {
                      bestDist = d;
                      bestNode = node;
                    }
                  }
                  if (bestNode) {
                    setHoverTip({
                      x: mx,
                      y: my,
                      title: bestNode.label,
                      subtitle: `${bestNode.sublabel} · Click to filter`,
                    });
                  } else {
                    setHoverTip(null);
                  }
                }
              }}
              onMouseUp={() => {
                dragRef.current.active = false;
              }}
              onMouseLeave={() => {
                dragRef.current.active = false;
                setHoverTip(null);
              }}
              className="w-full h-full cursor-grab active:cursor-grabbing"
            />

            {/* Floating Hover Tooltip */}
            {hoverTip && (
              <div
                className="pointer-events-none absolute z-20 px-3 py-1.5 rounded-xl bg-[#14100B]/95 border border-[#D4AF37]/60 text-[#FAF7F2] shadow-lg backdrop-blur"
                style={{
                  left: Math.min(420, Math.max(12, hoverTip.x + 12)),
                  top: Math.max(12, hoverTip.y - 44),
                }}
              >
                <div className="text-xs font-semibold text-[#D4AF37]">{hoverTip.title}</div>
                <div className="text-[11px] text-slate-300">{hoverTip.subtitle}</div>
              </div>
            )}

            {/* Birth-Year Timeline Scrubber Pill (bottom right) */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2 bg-[#14100B]/90 backdrop-blur px-3 py-1.5 rounded-xl border border-[rgba(212,175,55,0.35)] text-[11px] text-[#FAF7F2]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={yearFilterEnabled}
                  onChange={(e) => setYearFilterEnabled(e.target.checked)}
                  className="accent-[#D4AF37]"
                />
                <span className="font-semibold text-[#D4AF37]">Era:</span>
              </label>
              <input
                type="range"
                min={1850}
                max={2010}
                step={10}
                value={yearRange.from}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setYearFilterEnabled(true);
                  setYearRange({ from: v, to: Math.min(2025, v + 30) });
                }}
                className="w-24 accent-[#D4AF37]"
              />
              <span className="font-mono text-[10px]">
                {yearFilterEnabled ? `${yearRange.from}–${yearRange.to}` : "All Years"}
              </span>
            </div>

            {/* Clickable Legend Pill */}
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-2 bg-[#14100B]/90 backdrop-blur px-3 py-2 rounded-xl border border-[rgba(212,175,55,0.35)] text-[11px] text-[#FAF7F2]">
              {(["Exact", "Geocoded", "Approximate"] as DataConfidence[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setVisibleLayers((p) => ({ ...p, [k]: !p[k] }))}
                  className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded transition ${
                    visibleLayers[k] ? "opacity-100" : "opacity-40 line-through"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ background: CONFIDENCE_COLORS[k] }}
                  />
                  <span>
                    {k} (
                    {(k === "Exact"
                      ? stats?.exact
                      : k === "Geocoded"
                        ? stats?.geocoded
                        : stats?.approximate
                    )?.toLocaleString() ?? 0}
                    )
                  </span>
                </button>
              ))}
            </div>

            {loading && (
              <div className="absolute top-3 right-3 text-xs px-3 py-1 rounded-full bg-[#14100B]/90 text-[#D4AF37] border border-[rgba(212,175,55,0.4)]">
                Computing Vedic patterns...
              </div>
            )}
          </div>

          {/* Right Panel: Discovered Patterns + Matching Charts */}
          <div className="lg:col-span-5 bg-white border border-[rgba(184,134,11,0.28)] rounded-2xl p-4 h-[540px] flex flex-col shadow-sm">
            {selectedPerson ? (
              <div className="space-y-3 overflow-y-auto flex-1 pr-1">
                <button
                  onClick={() => setSelectedPerson(null)}
                  className="text-xs font-semibold text-[#B8860B] hover:underline"
                >
                  ← Back to Patterns & List
                </button>

                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif font-bold text-lg text-[#1A1A1A]">{selectedPerson.name}</h3>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0f6b36]/10 text-[#0f6b36] border border-[#0f6b36]/30">
                      {selectedPerson.confidence} · {selectedPerson.roddenRating}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B635B]">
                    {selectedPerson.birthDate} · {selectedPerson.birthTime} · {selectedPerson.birthPlace || selectedPerson.country}
                  </p>
                  {selectedPerson.lagna && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[11px] px-2 py-0.5 rounded bg-white border border-[rgba(184,134,11,0.3)] font-semibold text-[#8C6508]">
                        Lagna: {selectedPerson.lagna}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-white border border-[rgba(184,134,11,0.3)] font-semibold text-[#0f6b36]">
                        Rashi: {selectedPerson.moonSign}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-white border border-[rgba(184,134,11,0.3)] font-semibold text-[#3D3834]">
                        Nakshatra: {selectedPerson.moonNakshatra}
                      </span>
                    </div>
                  )}
                </div>

                {/* Inline North Indian Kundli Chart */}
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)] flex flex-col items-center">
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-[#8C6508] uppercase tracking-wider">
                      ☸ D1 Rasi Kundli (North Indian)
                    </span>
                    {inspectedChart && (
                      <span className="text-[11px] font-semibold text-[#0f6b36]">
                        {inspectedChart.lagnaRashi} Lagna
                      </span>
                    )}
                  </div>
                  {inspectLoading ? (
                    <div className="py-10 text-xs text-[#6B635B]">Calculating Kundli & Dashas...</div>
                  ) : inspectedChart ? (
                    <NorthIndianChart
                      lagnaNum={inspectedChart.lagnaNum}
                      planets={inspectedChart.planets}
                      size={235}
                      interactive={false}
                    />
                  ) : null}
                </div>

                {selectedPerson.lifeEvents.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#8C6508] uppercase tracking-wider">
                      Dated Events + Active Dasha ({selectedPerson.lifeEvents.length})
                    </h4>
                    <div className="space-y-1.5">
                      {(inspectedChart?.enrichedEvents || selectedPerson.lifeEvents).map((ev, i) => (
                        <div
                          key={i}
                          className={`text-xs px-2.5 py-2 rounded-lg border space-y-1 ${EVENT_BADGE_CLASS[ev.type]}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold">{ev.label}</span>
                            <span className="font-mono text-[11px] shrink-0">{ev.date}</span>
                          </div>
                          {ev.researchIssues?.includes("event") && <div>Wedding day unverified</div>}
                          {ev.researchIssues?.includes("birth") && <div>Birth details need verification</div>}
                          {ev.researchIssues?.includes("gender") && <div>P6 unavailable without gender</div>}
                          {"vimshottari" in ev && typeof ev.vimshottari === "string" && "yogini" in ev && typeof ev.yogini === "string" && (
                            <div className="flex flex-wrap gap-1.5 text-[10px]">
                              <span className="px-1.5 py-0.5 rounded bg-white/80 text-[#8C6508] border border-[rgba(184,134,11,0.25)] font-semibold">
                                Vimshottari: {ev.vimshottari}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white/80 text-[#0f6b36] border border-[#0f6b36]/25 font-semibold">
                                Yogini: {ev.yogini}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Link
                  href={`/dashboard/kundli?name=${encodeURIComponent(selectedPerson.name)}&date=${selectedPerson.birthDate}&time=${selectedPerson.birthTime}&place=${encodeURIComponent(selectedPerson.birthPlace)}&lat=${selectedPerson.latitude ?? ""}&lon=${selectedPerson.longitude ?? ""}&tz=${selectedPerson.tz ?? ""}`}
                  className="block w-full text-center py-2.5 rounded-xl bg-[#B8860B] hover:bg-[#8C6508] text-sm font-semibold text-white shadow-xs transition"
                >
                  Open Full Chart in AstroLife →
                </Link>
              </div>
            ) : (
              <div className="flex flex-col h-full overflow-hidden space-y-3">
                {/* Common Vedic Signatures Section */}
                <div className="border-b border-[rgba(184,134,11,0.2)] pb-3 space-y-2 shrink-0">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-serif font-bold text-[#B8860B]">
                      {eventType
                        ? `${EVENT_TABS.find((t) => t.id === eventType)?.emoji} Common Vedic Patterns in ${EVENT_TABS.find((t) => t.id === eventType)?.label}`
                        : "Common Vedic Signatures (Click to Filter)"}
                    </h2>
                    <span className="text-[11px] font-mono text-[#6B635B]">
                      n={indexedGroupCount.toLocaleString()}
                    </span>
                  </div>

                  {/* Top Lagnas + Moon Rashis */}
                  <div className="flex flex-wrap gap-1.5">
                    {topSignatures.lagnas.slice(0, 3).map((s) => (
                      <button
                        key={s.key}
                        onClick={() => setActivePattern((p) => (p === s.key ? "" : s.key))}
                        className={`text-[11px] px-2 py-1 rounded-lg border font-semibold transition ${
                          activePattern === s.key
                            ? "bg-[#B8860B] text-white border-[#B8860B]"
                            : "bg-[#FAF5EB] text-[#8C6508] border-[rgba(184,134,11,0.28)] hover:border-[#B8860B]"
                        }`}
                      >
                        {s.label} · {s.pct}% ({s.lift}×)
                      </button>
                    ))}
                    {topSignatures.moonRashis.slice(0, 2).map((s) => (
                      <button
                        key={s.key}
                        onClick={() => setActivePattern((p) => (p === s.key ? "" : s.key))}
                        className={`text-[11px] px-2 py-1 rounded-lg border font-semibold transition ${
                          activePattern === s.key
                            ? "bg-[#0f6b36] text-white border-[#0f6b36]"
                            : "bg-[#0f6b36]/10 text-[#0f6b36] border-[#0f6b36]/25 hover:border-[#0f6b36]"
                        }`}
                      >
                        {s.label} · {s.pct}% ({s.lift}×)
                      </button>
                    ))}
                  </div>

                  {/* Top Planetary & D9 Placements */}
                  <div className="flex flex-wrap gap-1.5">
                    {topSignatures.planets.slice(0, 4).map((s) => (
                      <button
                        key={s.key}
                        onClick={() => setActivePattern((p) => (p === s.key ? "" : s.key))}
                        className={`text-[11px] px-2 py-1 rounded-lg border font-semibold transition ${
                          activePattern === s.key
                            ? "bg-[#C9555F] text-white border-[#C9555F]"
                            : "bg-[#C9555F]/10 text-[#C9555F] border-[#C9555F]/25 hover:border-[#C9555F]"
                        }`}
                      >
                        {s.label} · {s.lift}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* Drawer Tab Switcher: Matching Charts vs What Stands Out */}
                <div className="flex items-center justify-between border-b border-[rgba(184,134,11,0.18)] pb-2 shrink-0">
                  <div className="inline-flex rounded-lg bg-[#FAF5EB] p-0.5 border border-[rgba(184,134,11,0.22)]">
                    <button
                      onClick={() => setDrawerTab("charts")}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        drawerTab === "charts" ? "bg-[#B8860B] text-white" : "text-[#6B635B]"
                      }`}
                    >
                      Matching Charts ({people.length})
                    </button>
                    <button
                      onClick={() => setDrawerTab("standsOut")}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        drawerTab === "standsOut" ? "bg-[#B8860B] text-white" : "text-[#6B635B]"
                      }`}
                    >
                      📊 What Stands Out
                    </button>
                  </div>
                </div>

                {drawerTab === "charts" ? (
                  <div className="space-y-2 overflow-y-auto flex-1 pr-1">
                    {people.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPerson(p)}
                        className="w-full text-left p-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#FAF5EB] border border-[rgba(184,134,11,0.2)] hover:border-[#B8860B] transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#1A1A1A] truncate">{p.name}</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-[rgba(184,134,11,0.25)] text-[#8C6508]">
                            {p.roddenRating}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B635B] flex items-center justify-between mt-1 gap-2">
                          <span className="truncate">
                            {p.lagna ? `${p.lagna} Lagna · ${p.moonSign} · ${p.moonNakshatra}` : p.birthPlace || p.country}
                          </span>
                          {p.eventCount > 0 && (
                            <span className="text-[#C9555F] font-semibold shrink-0">{p.eventCount} events</span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4 overflow-y-auto flex-1 pr-1">
                    {/* Birth Decades Histogram */}
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-bold text-[#8C6508] uppercase tracking-wider">
                        Birth Decades Distribution (Click bar to filter)
                      </h3>
                      <div className="flex items-end gap-1 h-24 pt-2 px-1 bg-[#FAF7F2] rounded-xl border border-[rgba(184,134,11,0.2)]">
                        {(() => {
                          const maxC = Math.max(1, ...decades.map((d) => d.count));
                          return decades.slice(-16).map((d) => {
                            const hPct = Math.max(6, Math.round((d.count / maxC) * 100));
                            return (
                              <button
                                key={d.decade}
                                onClick={() => {
                                  setYearFilterEnabled(true);
                                  setYearRange({ from: d.decade, to: d.decade + 9 });
                                }}
                                title={`${d.decade}s: ${d.count} charts`}
                                className="flex-1 flex flex-col items-center justify-end h-full group"
                              >
                                <div
                                  className="w-full rounded-t bg-[#B8860B]/70 group-hover:bg-[#B8860B] transition"
                                  style={{ height: `${hPct}%` }}
                                />
                                <span className="text-[8px] font-mono text-[#6B635B] mt-0.5">
                                  {String(d.decade).slice(2)}
                                </span>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {/* Top Professions / Categories */}
                    <div className="space-y-1.5">
                      <h3 className="text-xs font-bold text-[#8C6508] uppercase tracking-wider">
                        Top Categories in Matched Group
                      </h3>
                      <div className="space-y-1.5">
                        {categories.slice(0, 8).map((c) => {
                          const pct = stats?.total ? Math.round((c.count / stats.total) * 100) : 0;
                          return (
                            <div key={c.category} className="space-y-0.5">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium text-[#1A1A1A] truncate">{c.category}</span>
                                <span className="font-mono text-[#8C6508]">{c.count.toLocaleString()} ({pct}%)</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#FAF5EB] overflow-hidden">
                                <div
                                  className="h-full bg-[#B8860B] rounded-full"
                                  style={{ width: `${Math.max(4, pct)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Ask Shastric Knowledge Base Bar */}
        <div className="bg-white border border-[rgba(184,134,11,0.25)] rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#8C6508] uppercase tracking-wider">
              📜 Shastric Concept Lookup (602 Q&A):
            </span>
            {STARTER_PILLS.map((pill) => (
              <button
                key={pill}
                onClick={() => runAskQuery(pill)}
                className="text-xs px-3 py-1 rounded-full bg-[#FAF5EB] hover:bg-[#B8860B] text-[#3D3834] hover:text-white border border-[rgba(184,134,11,0.25)] font-medium transition"
              >
                {pill}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAskQuery(askInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={askInput}
              onChange={(e) => setAskInput(e.target.value)}
              placeholder="Ask any Jyotish concept (e.g., What is Karakamsha? What is Vipreet Rajayoga?)..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)] focus:border-[#B8860B] text-sm text-[#1A1A1A] placeholder-[#6B635B] outline-none"
            />
            <button
              type="submit"
              disabled={kbLoading}
              className="px-5 py-2 rounded-xl bg-[#B8860B] hover:bg-[#8C6508] disabled:opacity-50 text-sm font-semibold text-white transition"
            >
              {kbLoading ? "Searching..." : "Ask"}
            </button>
          </form>

          {kbAnswers.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {kbAnswers.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[rgba(184,134,11,0.25)] space-y-1"
                >
                  <div className="text-xs font-bold text-[#8C6508]">{item.question}</div>
                  <p className="text-xs text-[#3D3834] leading-relaxed">{item.answer}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
