"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import "@/app/dashboard/shared.css";
import { calculateADDestiny, calculateDestiny } from "@/lib/astro-engine/destiny";
import type { ADDestinyBand, AntardashaDestinyResult, DashaBand } from "@/lib/astro-engine/destiny";
import { PremiumFeature } from "@/components/premium-feature";
import { useUserChart } from "@/lib/user-chart";
import { useLanguage } from "@/lib/language-context";
import { EngineEmptyState } from "@/components/engine/engine-intro";
import { ClinicalPredictiveDossier } from "@/components/clinical/ClinicalPredictiveDossier";

const PLANET_SHORT: Record<string, string> = {
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
};

function toDate(d: Date | string | number | undefined | null): Date {
  if (!d) return new Date();
  if (d instanceof Date) return isNaN(d.getTime()) ? new Date() : d;
  const parsed = new Date(d);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function formatPeriodDate(date: Date | string | number | undefined | null) {
  const d = toDate(date);
  return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

type ADGraphPoint = ADDestinyBand & { x: number; y: number };

function AntardashaFlowCanvas({ selectedMd, adResult }: { selectedMd: DashaBand; adResult: AntardashaDestinyResult }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedMd || !adResult?.bands?.length) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const L = 76;
    const R = 24;
    const T = 72;
    const plotH = 286;
    const axisTop = T + plotH + 22;
    const chartW = W - L - R;
    const sDate = toDate(selectedMd.start);
    const eDate = toDate(selectedMd.end);
    const mdStart = sDate.getTime();
    const mdEnd = eDate.getTime();
    const mdDuration = Math.max(1, mdEnd - mdStart);
    const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
    const toX = (date: Date | string | number) => L + clamp(((toDate(date).getTime() - mdStart) / mdDuration) * chartW, 0, chartW);
    const scoreTicks = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0];
    const toY = (score: number) => T + plotH - (clamp(score, 0, 100) / 100) * plotH;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(L, T, chartW, plotH, 8);
    ctx.clip();

    adResult.bands.forEach((band) => {
      const sx = toX(band.start);
      const ex = toX(band.end);
      ctx.fillStyle = `${band.color}18`;
      ctx.fillRect(sx, T, Math.max(3, ex - sx), plotH);
      ctx.strokeStyle = `${band.color}66`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, T);
      ctx.lineTo(sx, T + plotH);
      ctx.stroke();

    });

    scoreTicks.forEach((score) => {
      const y = toY(score);
      ctx.strokeStyle = score % 20 === 0 ? "rgba(96,88,144,0.24)" : "rgba(96,88,144,0.13)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(L, y);
      ctx.lineTo(L + chartW, y);
      ctx.stroke();
    });

    const points: ADGraphPoint[] = adResult.bands.map((band) => {
      const x = (toX(band.start) + toX(band.end)) / 2;
      return { ...band, x, y: toY(band.score) };
    });

    const grad = ctx.createLinearGradient(0, T, 0, T + plotH);
    grad.addColorStop(0, "rgba(250,204,21,0.22)");
    grad.addColorStop(1, "rgba(250,204,21,0.03)");
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) {
        ctx.moveTo(point.x, T + plotH);
        ctx.lineTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    });
    ctx.lineTo(points[points.length - 1].x, T + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.strokeStyle = "rgba(250,204,21,0.96)";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(250,204,21,0.5)";
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    const peakPoint = points.reduce((best, point) => point.score > best.score ? point : best, points[0]);
    const lowPoint = points.reduce((best, point) => point.score < best.score ? point : best, points[0]);

    points.forEach((point) => {
      const isPeak = point === peakPoint;
      const isLow = point === lowPoint;
      ctx.beginPath();
      ctx.arc(point.x, point.y, isPeak || isLow ? 8 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isPeak ? "#22c55e" : isLow ? "#ef4444" : point.color;
      ctx.fill();
      ctx.lineWidth = isPeak || isLow ? 3 : 1.5;
      ctx.strokeStyle = "#1A1A1A";
      ctx.stroke();
    });

    [
      { point: peakPoint, label: `Peak ${peakPoint.score}%`, color: "#22c55e", above: true },
      { point: lowPoint, label: `Low ${lowPoint.score}%`, color: "#ef4444", above: false },
    ].forEach(({ point, label, color, above }) => {
      const nearTop = point.y < T + 48;
      const placeAbove = above && !nearTop;
      const labelY = placeAbove ? Math.max(T + 24, point.y - 32) : Math.min(T + plotH - 18, point.y + 34);
      ctx.strokeStyle = `${color}99`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(point.x, placeAbove ? labelY + 14 : labelY - 14);
      ctx.stroke();
      ctx.font = "bold 13px Outfit, sans-serif";
      const textW = ctx.measureText(label).width + 24;
      const x = clamp(point.x - textW / 2, L + 4, L + chartW - textW - 4);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.strokeStyle = `${color}88`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x, labelY - 13, textW, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.fillText(label, x + textW / 2, labelY + 5);
    });

    ctx.restore();

    adResult.bands.forEach((band) => {
      const sx = toX(band.start);
      const ex = toX(band.end);
      const bandW = Math.max(3, ex - sx);
      const labelX = (sx + ex) / 2;
      const mdShort = PLANET_SHORT[selectedMd.planet] ?? selectedMd.planet;
      const adShort = PLANET_SHORT[band.adPlanet] ?? band.adPlanet;
      const compact = bandW < 132;

      ctx.save();
      ctx.beginPath();
      ctx.rect(sx + 4, 6, Math.max(1, bandW - 8), T - 12);
      ctx.clip();
      ctx.textAlign = "center";
      ctx.fillStyle = band.color;
      ctx.font = `bold ${compact ? 12 : 13}px Outfit, sans-serif`;
      ctx.fillText(`${mdShort}/${adShort}`, labelX, 30);
      ctx.fillStyle = "#6B635B";
      const bStart = toDate(band.start);
      const bEnd = toDate(band.end);
      ctx.fillText(`(${bStart.getFullYear()}-${bEnd.getFullYear()})`, labelX, 49);
      ctx.restore();
    });

    scoreTicks.forEach((score) => {
      const y = toY(score);
      ctx.fillStyle = "#6B635B";
      ctx.font = "10.5px Outfit, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`${score}%`, L - 12, y + 4);
    });

    ctx.strokeStyle = "rgba(184,134,11,0.22)";
    ctx.beginPath();
    ctx.moveTo(L, axisTop);
    ctx.lineTo(L + chartW, axisTop);
    ctx.stroke();

    const startYear = sDate.getFullYear();
    const endYear = eDate.getFullYear();
    for (let year = startYear; year <= endYear; year += 1) {
      const x = toX(new Date(year, 0, 1));
      ctx.strokeStyle = "rgba(184,134,11,0.22)";
      ctx.beginPath();
      ctx.moveTo(x, axisTop);
      ctx.lineTo(x, axisTop + 18);
      ctx.stroke();
    }

    let lastLabelX = -999;
    adResult.bands.forEach((band) => {
      const bStart = toDate(band.start);
      const x = toX(bStart);
      ctx.strokeStyle = band.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, axisTop + 14);
      ctx.lineTo(x, axisTop + 34);
      ctx.stroke();
      if (x - lastLabelX >= 48) {
        ctx.fillStyle = band.color;
        ctx.font = "bold 13px Outfit, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(bStart.getFullYear()), x, axisTop + 50);
        ctx.fillStyle = "#6B635B";
        ctx.font = "11px Outfit, sans-serif";
        ctx.fillText(`${PLANET_SHORT[selectedMd.planet] ?? selectedMd.planet}/${PLANET_SHORT[band.adPlanet] ?? band.adPlanet}`, x, axisTop + 66);
        lastLabelX = x;
      }
    });

    ctx.fillStyle = "#6B635B";
    ctx.font = "12px Outfit, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Score trend line · same scale as AD intelligence", L, H - 14);
    ctx.textAlign = "center";
    ctx.fillText("| = yearly marker · colored labels = AD start year", L + chartW / 2, H - 14);
    ctx.textAlign = "right";
    ctx.fillText("Green = peak · Red = low · Bands = Antardasha", L + chartW, H - 14);
  }, [selectedMd, adResult]);

  return (
    <div style={{width:"100%",borderRadius:8,background:"#FFFFFF",border:"1px solid rgba(184,134,11,0.22)",padding:14,overflowX:"auto",boxShadow:"0 4px 20px rgba(184,134,11,0.05)"}}>
      <canvas
        ref={canvasRef}
        width={1600}
        height={470}
        style={{display:"block",width:"100%",minWidth:900,height:"auto",borderRadius:8}}
      />
    </div>
  );
}

export default function DestinyPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTab, setActiveTab] = useState<"curve"|"areas"|"dashas"|"now">("curve");
  const [showYoginiOverlay, setShowYoginiOverlay] = useState(true);
  const [showSynergyOverlay, setShowSynergyOverlay] = useState(true);
  const [hoveredAge, setHoveredAge] = useState<number | null>(null);
  const [dashaView, setDashaView] = useState<"md"|"ad">("md");

  const { birth, chart, hasUserChart, loading } = useUserChart();
  const { t } = useLanguage();
  const effectiveDob = chart?.dob || birth?.dob || "2000-01-01";
  const effectiveName = chart?.name || birth?.name || "Your Chart";

  const result = useMemo(() => {
    if (!chart?.planets || !chart?.dashas) return null;
    return calculateDestiny(chart.planets as never, chart.dashas, effectiveDob, chart.lagnaNum ?? 0);
  }, [chart, effectiveDob]);

  const [selection, setSelection] = useState<{ result: typeof result; index: number } | null>(null);
  const selectedMdIndex = selection && selection.result === result
    ? selection.index
    : Math.max(0, result?.bands.findIndex(
        (band) => band.startAge <= result.currentAge && result.currentAge < band.endAge
      ) ?? 0);
  const setSelectedMdIndex = (index: number) => setSelection({ result, index });

  const selectedMd = useMemo(() => {
    if (!result || !result.bands?.length) return null;
    return (
      result.bands[selectedMdIndex] ??
      result.bands.find((band) => band.startAge <= result.currentAge && result.currentAge < band.endAge) ??
      result.bands[0]
    );
  }, [result, selectedMdIndex]);

  const adResult = useMemo(() => {
    if (!selectedMd || !chart?.planets) return null;
    const sStart = toDate(selectedMd.start);
    const sEnd = toDate(selectedMd.end);
    const durYrs = Math.max(1, (sEnd.getTime() - sStart.getTime()) / (365.24219 * 24 * 3600 * 1000));
    return calculateADDestiny(
      selectedMd.planet,
      sStart,
      sEnd,
      durYrs,
      chart.planets as never,
      chart.lagnaNum ?? 0,
    );
  }, [selectedMd, chart]);

  // Draw canvas curve
  useEffect(() => {
    const canvas = canvasRef.current; if(!canvas) return;
    const ctx = canvas.getContext("2d"); if(!ctx) return;
    if (!result) return;
    const W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#FAF7F2"; ctx.fillRect(0,0,W,H);

    const maxAge=90, L=48, R=28, T=16, B=32;
    const chartW=W-L-R, chartH=H-T-B;

    // Grid
    ctx.strokeStyle="#1e1a3a"; ctx.lineWidth=0.5;
    [20,30,40,50,60,70,80,90].forEach(v=>{
      const y=T+chartH-(v/100*chartH);
      ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(W-R,y); ctx.stroke();
      ctx.fillStyle="#6B635B"; ctx.font="9px Outfit,sans-serif";
      ctx.textAlign="right"; ctx.fillText(v+"%",L-4,y+3);
    });
    [0,10,20,30,40,50,60,70,80,90].forEach(a=>{
      const x=L+(a/maxAge*chartW);
      const baseYear = result.points[0]?.year;
      const axisYear = result.points.find((point) => point.age === a)?.year ?? (typeof baseYear === "number" ? baseYear + a : a);
      ctx.beginPath(); ctx.moveTo(x,T); ctx.lineTo(x,T+chartH); ctx.stroke();
      ctx.fillStyle="#6B635B"; ctx.font="9px Outfit,sans-serif";
      ctx.textAlign="center";
      ctx.fillText(String(axisYear),x,H-4);
    });

    // Dasha bands
    result.bands.forEach(b=>{
      const sx=L+(b.startAge/maxAge*chartW);
      const ex=L+(Math.min(b.endAge,maxAge)/maxAge*chartW);
      ctx.fillStyle=b.color+"18"; ctx.fillRect(sx,T,ex-sx,chartH);
      ctx.fillStyle=b.color+"99"; ctx.font="bold 8px Outfit,sans-serif";
      ctx.textAlign="center"; ctx.fillText(b.planet,(sx+ex)/2,T+12);
    });

    // Gradient fill
    const grad=ctx.createLinearGradient(0,T,0,T+chartH);
    grad.addColorStop(0,"rgba(200,160,48,0.25)"); grad.addColorStop(1,"rgba(200,160,48,0)");
    ctx.beginPath();
    result.points.forEach((p,i)=>{
      const x=L+(p.age/maxAge*chartW), y=T+chartH-(p.score/100*chartH);
      if(i===0){ctx.moveTo(x,T+chartH); ctx.lineTo(x,y);}
      else ctx.lineTo(x,y);
    });
    const last=result.points[result.points.length-1];
    ctx.lineTo(L+(last.age/maxAge*chartW),T+chartH);
    ctx.closePath(); ctx.fillStyle=grad; ctx.fill();

    // Spread Ribbon between Vimshottari (Gold) & Yogini (Blue)
    if (showYoginiOverlay && showSynergyOverlay && result.yoginiPoints?.length) {
      for (let i = 0; i < result.points.length - 1; i++) {
        const p1 = result.points[i];
        const p2 = result.points[i + 1];
        const y1 = result.yoginiPoints[i];
        const y2 = result.yoginiPoints[i + 1];
        if (!y1 || !y2) continue;
        const x1 = L + (p1.age / maxAge * chartW);
        const x2 = L + (p2.age / maxAge * chartW);
        const vy1 = T + chartH - (p1.score / 100 * chartH);
        const vy2 = T + chartH - (p2.score / 100 * chartH);
        const yy1 = T + chartH - (y1.score / 100 * chartH);
        const yy2 = T + chartH - (y2.score / 100 * chartH);
        const midAvg = (p1.score + y1.score + p2.score + y2.score) / 4;
        const hasHiddenFriction = (p1.score >= 65 && y1.score < 46) || (p2.score >= 65 && y2.score < 46);
        const isOpportunity = !hasHiddenFriction && (midAvg >= 60 || y1.score >= p1.score);
        ctx.beginPath();
        ctx.moveTo(x1, vy1);
        ctx.lineTo(x2, vy2);
        ctx.lineTo(x2, yy2);
        ctx.lineTo(x1, yy1);
        ctx.closePath();
        ctx.fillStyle = isOpportunity ? "rgba(22, 163, 74, 0.13)" : "rgba(239, 68, 68, 0.10)";
        ctx.fill();
      }
    }

    // Curve line (Vimshottari 120Y)
    ctx.beginPath();
    result.points.forEach((p,i)=>{
      const x=L+(p.age/maxAge*chartW), y=T+chartH-(p.score/100*chartH);
      if (i === 0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    });
    ctx.strokeStyle="rgba(200,160,48,0.9)"; ctx.lineWidth=2; ctx.stroke();

    // Yogini 36-Year Fast Overlay line
    if (showYoginiOverlay && result.yoginiPoints?.length) {
      ctx.save();
      ctx.beginPath();
      result.yoginiPoints.forEach((yp, i) => {
        const x = L + (yp.age / maxAge * chartW);
        const y = T + chartH - (yp.score / 100 * chartH);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // Dual-Clock Combined Synergy Curve (52% Vimshottari + 48% Yogini)
    if (showSynergyOverlay && result.points.some((p) => typeof p.synergyScore === "number")) {
      ctx.save();
      ctx.beginPath();
      result.points.forEach((p, i) => {
        const val = p.synergyScore ?? p.score;
        const x = L + (p.age / maxAge * chartW);
        const y = T + chartH - (val / 100 * chartH);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // NOW line
    const nowX=L+(result.currentAge/maxAge*chartW);
    ctx.beginPath(); ctx.moveTo(nowX,T); ctx.lineTo(nowX,T+chartH);
    ctx.strokeStyle="#22c55e"; ctx.lineWidth=1.5; ctx.stroke();
    ctx.fillStyle="#22c55e"; ctx.font="bold 8px Outfit,sans-serif";
    ctx.textAlign="center"; ctx.fillText("NOW",nowX,T+chartH+14);

    // Peak dot: plot at the actual highest-scoring curve point inside the adult peak band (18..75)
    const pkBand=result.peak;
    if(pkBand){
      const bandPoints = result.points.filter(
        (p) => p.age >= Math.max(18, Math.floor(pkBand.startAge)) && p.age <= Math.min(75, Math.ceil(pkBand.endAge))
      );
      const summit = [...bandPoints].sort((a, b) => b.score - a.score)[0];
      const rawMid = Math.round((pkBand.startAge+pkBand.endAge)/2);
      const pkAge=summit ? summit.age : Math.min(75, Math.max(18, rawMid));
      const pkScore=summit ? summit.score : (result.points.find(p=>p.age===pkAge)?.score||pkBand.score);
      const pkX=L+(pkAge/maxAge*chartW), pkY=T+chartH-(pkScore/100*chartH);
      ctx.beginPath(); ctx.arc(pkX,pkY,5,0,Math.PI*2);
      ctx.fillStyle="#c8a030"; ctx.fill();
      ctx.fillStyle="#c8a030"; ctx.font="bold 8px Outfit,sans-serif";
      ctx.textAlign="center"; ctx.fillText("PEAK",pkX,pkY-10);
    }

    // Interactive Hover Crosshair & Data Points
    if (hoveredAge !== null) {
      const hp = result.points.find((p) => p.age === hoveredAge);
      const hyp = result.yoginiPoints?.find((yp) => yp.age === hoveredAge);
      if (hp) {
        const hx = L + (hp.age / maxAge * chartW);
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.moveTo(hx, T);
        ctx.lineTo(hx, T + chartH);
        ctx.strokeStyle = "rgba(71, 85, 105, 0.7)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();

        const drawHoverDot = (val: number, fill: string) => {
          const hy = T + chartH - (val / 100 * chartH);
          ctx.beginPath();
          ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        };
        drawHoverDot(hp.score, "#c8a030");
        if (showYoginiOverlay && hyp) drawHoverDot(hyp.score, "#0284c7");
        if (showSynergyOverlay && typeof hp.synergyScore === "number") drawHoverDot(hp.synergyScore, "#16a34a");
      }
    }
  }, [result, showYoginiOverlay, showSynergyOverlay, hoveredAge]);

  if (loading || !hasUserChart || !result) {
    return (
      <EngineEmptyState
        engineName="Destiny Curve"
        engineIcon="📈"
        whatItAnalyzes={["Life-score curve", "Peak & challenge periods", "6 life-area scores", "Dasha-based timing"]}
      />
    );
  }

  return (
    <div className="page">
      <div className="page-tag">{t("destiny.page_tag")}</div>
      <h1 className="page-title serif">{t("destiny.page_title")}</h1>
      <p className="page-sub">Dasha-based life scoring · Peak & challenge periods · 6 life area scores</p>
      <PremiumFeature feature="Destiny Curve">

      {/* HEADER */}
      <div className="header-card">
        <div className="header-orb"/>
        <div style={{position:"relative",zIndex:1}}>
          <div style={{fontSize:11,letterSpacing:"2px",textTransform:"uppercase",color:"#c8a030",marginBottom:6}}>📈 Destiny Curve Analysis</div>
          <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:26,fontWeight:600,color:"#1A1A1A"}}>{effectiveName}</div>
          <div style={{fontSize:13,color:"#6B635B",marginTop:4}}>Age {result.currentAge} · {result.currentDasha} Mahadasha · Score {result.currentScore}%</div>
        </div>
        <div style={{display:"flex",gap:12,flexWrap:"wrap",position:"relative",zIndex:1}}>
          <div className="hstat">
            <div className="hstat-n">{result.currentScore}%</div>
            <div className="hstat-l">NOW</div>
          </div>
          <div className="hstat">
            <div className="hstat-n" style={{color:"#22c55e",fontSize:16}}>{result.peak?.planet}</div>
            <div className="hstat-l">PEAK DASHA</div>
          </div>
          <div className="hstat">
            <div className="hstat-n" style={{color:"#ef4444",fontSize:16}}>{result.challenge?.planet}</div>
            <div className="hstat-l">CHALLENGE</div>
          </div>
        </div>
      </div>

      <div className="summary-strip">📈 {result.summary}</div>

      {/* TABS */}
      <div className="tabs">
        {([["curve","Life Curve"],["now","Now & Next"],["areas","6 Life Areas"],["dashas","Dasha & Navtara Analysis"]] as const).map(([t,l])=>(
          <button key={t} className={`tab ${activeTab===t?"active":""}`} onClick={()=>setActiveTab(t)}>{l}</button>
        ))}
      </div>

      {/* ── CURVE TAB ── */}
      {activeTab==="curve" && (
        <div>
          <div className="card" style={{marginBottom:16}}>
            <div className="card-tag">✦ Destiny Curve — Age 0 to 90</div>
            <div className="card-title serif">Your Life Score Timeline</div>
            <div style={{position:"relative"}}>
              <canvas
                ref={canvasRef}
                width={760}
                height={300}
                onMouseMove={(e) => {
                  const canvas = canvasRef.current;
                  if (!canvas) return;
                  const rect = canvas.getBoundingClientRect();
                  const canvasX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
                  const L = 48, R = 28, maxAge = 90;
                  const chartW = canvas.width - L - R;
                  const age = Math.min(maxAge, Math.max(0, Math.round(((canvasX - L) / chartW) * maxAge)));
                  setHoveredAge(age);
                }}
                onMouseLeave={() => setHoveredAge(null)}
                style={{width:"100%",height:"auto",borderRadius:8,cursor:"crosshair",display:"block"}}
              />
              {hoveredAge !== null && (() => {
                const hp = result.points.find((p) => p.age === hoveredAge);
                const hyp = result.yoginiPoints?.find((yp) => yp.age === hoveredAge);
                if (!hp) return null;
                const spread = hyp ? hyp.score - hp.score : 0;
                const leftPct = Math.min(72, Math.max(4, (hoveredAge / 90) * 100));
                return (
                  <div
                    style={{
                      position:"absolute",
                      top:10,
                      left:`${leftPct}%`,
                      pointerEvents:"none",
                      background:"rgba(255,253,248,0.96)",
                      border:"1px solid rgba(184,134,11,0.38)",
                      borderRadius:8,
                      padding:"8px 11px",
                      boxShadow:"0 8px 24px rgba(15,23,42,0.12)",
                      fontSize:11,
                      color:"#1E293B",
                      minWidth:195,
                      zIndex:10,
                    }}
                  >
                    <div style={{fontWeight:800,color:"#0F172A",marginBottom:4}}>
                      Age {hp.age} · {hp.year}
                    </div>
                    <div style={{color:"#92400E"}}>
                      <strong>Vimshottari:</strong> {hp.score}% · {hp.dasha}{hp.adDasha ? `/${hp.adDasha}` : ""}
                      {hp.navtara ? ` (${hp.navtara.taraName})` : ""}
                    </div>
                    {hyp && (
                      <div style={{color:"#0369A1",marginTop:2}}>
                        <strong>Yogini:</strong> {hyp.score}% · {hyp.yogini}/{hyp.adYogini} (Cycle #{hyp.occurrenceNumber})
                      </div>
                    )}
                    {typeof hp.synergyScore === "number" && (
                      <div style={{color:"#15803D",marginTop:2,fontWeight:700}}>
                        Synergy: {hp.synergyScore}% {hyp ? `(${spread >= 0 ? `+${spread}` : spread} spread)` : ""}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
            <div style={{display:"flex",gap:16,marginTop:12,flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",fontSize:11,color:"#6B635B"}}>
              <div style={{display:"flex",gap:14,flexWrap:"wrap",alignItems:"center"}}>
                <span style={{color:"#c8a030"}}>━ Vimshottari (120Y)</span>
                {showYoginiOverlay && <span style={{color:"#0284c7"}}>╌ Yogini Pulse (36Y)</span>}
                {showSynergyOverlay && <span style={{color:"#16a34a",fontWeight:600}}>━ Synergy &amp; Spread Ribbon</span>}
                <span style={{color:"#22c55e"}}>┃ Current Age</span>
                <span>Hover chart for year breakdown</span>
              </div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <button
                  type="button"
                  onClick={() => setShowSynergyOverlay((v) => !v)}
                  style={{
                    fontSize:11,fontWeight:700,padding:"4px 10px",borderRadius:999,cursor:"pointer",
                    border:"1px solid rgba(22,163,74,0.35)",
                    background:showSynergyOverlay?"rgba(22,163,74,0.1)":"#FFFFFF",
                    color:"#15803d",
                  }}
                >
                  {showSynergyOverlay ? "Hide Synergy & Ribbon" : "Show Synergy & Ribbon"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowYoginiOverlay((v) => !v)}
                  style={{
                    fontSize:11,fontWeight:700,padding:"4px 10px",borderRadius:999,cursor:"pointer",
                    border:"1px solid rgba(2,132,199,0.35)",
                    background:showYoginiOverlay?"rgba(2,132,199,0.1)":"#FFFFFF",
                    color:"#0369a1",
                  }}
                >
                  {showYoginiOverlay ? "Hide Yogini Overlay" : "Show Yogini Overlay"}
                </button>
              </div>
            </div>
            {result.currentYogini && (
              <div style={{marginTop:10,padding:"8px 12px",borderRadius:8,background:"#F8FAFC",border:"1px solid rgba(2,132,199,0.2)",fontSize:12,color:"#334155"}}>
                <strong style={{color:"#0369a1"}}>Active Yogini:</strong> {result.currentYogini.yogini} ({result.currentYogini.lord}) · Occ #{result.currentYogini.occurrenceNumber} · AD: {result.currentYogini.adYogini} ({result.currentYogini.adLord}) · Score <strong>{result.currentYogini.score}%</strong> — <span style={{fontWeight:700}}>{result.currentYogini.confluenceLabel}</span>
              </div>
            )}
          </div>

          {/* Peak & Challenge */}
          <div className="grid-2">
            <div className="card" style={{borderColor:"rgba(200,160,48,0.3)"}}>
              <div className="card-tag">🌟 Peak Period</div>
              <div className="card-title serif">{result.peak?.planet} Mahadasha</div>
              <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:36,fontWeight:700,color:"#c8a030",lineHeight:1,marginBottom:4}}>
                {result.peak?.score}%
              </div>
              <div style={{fontSize:13,color:"#6B635B"}}>
                {toDate(result.peak?.start).getFullYear()} – {toDate(result.peak?.end).getFullYear()}
              </div>
              <div style={{fontSize:12,color:"#4A4238",marginTop:8,lineHeight:1.7}}>
                This is your highest scoring Mahadasha period. Maximum energy, opportunities, and life force are available. Plan important milestones in this window.
              </div>
            </div>
            <div className="card" style={{borderColor:"rgba(239,68,68,0.3)"}}>
              <div className="card-tag">⚠️ Challenge Period</div>
              <div className="card-title serif">{result.challenge?.planet} Mahadasha</div>
              <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:36,fontWeight:700,color:"#ef4444",lineHeight:1,marginBottom:4}}>
                {result.challenge?.score}%
              </div>
              <div style={{fontSize:13,color:"#6B635B"}}>
                {toDate(result.challenge?.start).getFullYear()} – {toDate(result.challenge?.end).getFullYear()}
              </div>
              <div style={{fontSize:12,color:"#4A4238",marginTop:8,lineHeight:1.7}}>
                This period requires extra patience and preparation. Focus on inner work, remedies, and building foundations rather than expecting quick results.
              </div>
            </div>
          </div>

          {result.confluenceZones && result.confluenceZones.length > 0 && (
            <div className="card" style={{marginTop:16}}>
              <div className="card-tag">✦ Dual-Clock Confluence (Vimshottari 120Y × Yogini 36Y)</div>
              <div className="card-title serif">Key Resonance &amp; Caution Windows</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:10,marginTop:8}}>
                {[...result.confluenceZones]
                  .sort((a, b) => {
                    const rank = (z: typeof a) => {
                      const isActive = z.startAge <= result.currentAge && result.currentAge <= z.endAge ? 100 : 0;
                      const isFutureOrRecent = z.endAge >= result.currentAge - 2 ? 30 : 0;
                      const isPrimeCareer = z.startAge >= 22 && z.startAge <= 65 ? 20 : 0;
                      const kindWeight = z.kind === "double_breakthrough" ? 15 : z.kind === "silent_uplift" ? 10 : 5;
                      const span = Math.min(8, z.endAge - z.startAge + 1);
                      return isActive + isFutureOrRecent + isPrimeCareer + kindWeight + span;
                    };
                    return rank(b) - rank(a);
                  })
                  .slice(0, 6)
                  .sort((a, b) => a.startAge - b.startAge)
                  .map((z, idx) => {
                  const accent = z.kind === "double_breakthrough" ? "#15803d" : z.kind === "hidden_friction" ? "#b91c1c" : "#0369a1";
                  const bg = z.kind === "double_breakthrough" ? "rgba(34,197,94,0.06)" : z.kind === "hidden_friction" ? "rgba(239,68,68,0.06)" : "rgba(2,132,199,0.06)";
                  return (
                    <div key={idx} style={{padding:10,borderRadius:8,background:bg,border:`1px solid ${accent}33`}}>
                      <div style={{fontSize:11,fontWeight:800,color:accent}}>{z.title}</div>
                      <div style={{fontSize:11,color:"#4A4238",marginTop:3}}>Ages {z.startAge}–{z.endAge} ({z.startYear}–{z.endYear})</div>
                      <div style={{fontSize:11,color:"#6B635B",marginTop:4,lineHeight:1.45}}>{z.guidance}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── NOW TAB ── */}
      {activeTab==="now" && (
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div className="grid-2">
            {result.currentDrivers.map(d=>(
              <div key={`${d.role}-${d.planet}`} className="card" style={{borderColor:d.tone==="support"?"rgba(34,197,94,0.3)":d.tone==="caution"?"rgba(239,68,68,0.3)":"rgba(200,160,48,0.3)"}}>
                <div className="card-tag">✦ {d.role} Driver</div>
                <div className="card-title serif">{d.planet}</div>
                <span className={`badge ${d.tone==="support"?"badge-green":d.tone==="caution"?"badge-red":"badge-gold"}`}>{d.tone}</span>
                <div style={{fontSize:12,color:"#4A4238",lineHeight:1.75,marginTop:10}}>{d.message}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-tag">✦ Next 5 Years</div>
            <div className="card-title serif">Milestone Watch</div>
            {result.nextMilestones.map(m=>(
              <div key={`${m.year}-${m.age}`} style={{display:"flex",gap:12,alignItems:"center",padding:"9px 0",borderBottom:"1px solid rgba(184,134,11,0.18)"}}>
                <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:22,fontWeight:700,color:m.trend==="rise"?"#22c55e":m.trend==="dip"?"#ef4444":"#c8a030",width:48}}>{m.score}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:12,fontWeight:600,color:"#1A1A1A"}}>Age {m.age} · {m.year} · {m.trend}</div>
                  <div style={{fontSize:11,color:"#6B635B",lineHeight:1.6}}>{m.message}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-tag">✦ Action Plan</div>
            <div className="card-title serif">Current Dasha Guidance</div>
            {result.actionPlan.map((line,i)=>(
              <div key={i} style={{fontSize:12,color:"#4A4238",lineHeight:1.75,padding:"7px 0",borderBottom:i===result.actionPlan.length-1?"none":"1px solid rgba(184,134,11,0.18)"}}>
                {i+1}. {line}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── AREAS TAB ── */}
      {activeTab==="areas" && (
        <div>
          <div className="grid-3" style={{gap:14}}>
            {result.areas.map(a=>(
              <div key={a.name} className="card" style={{borderColor:`${a.color}33`,textAlign:"center"}}>
                <div style={{fontSize:32,marginBottom:8}}>{a.icon}</div>
                <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:16,fontWeight:600,color:"#1A1A1A",marginBottom:8}}>{a.name}</div>
                <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:44,fontWeight:700,color:a.color,lineHeight:1,marginBottom:4}}>
                  {a.score}
                </div>
                <div className="bar-track" style={{marginBottom:8}}>
                  <div className="bar-fill" style={{width:`${a.score}%`,background:a.color}}/>
                </div>
                <span className={`badge ${a.status==="Strong"?"badge-green":a.status==="Average"?"badge-gold":"badge-red"}`}>
                  {a.status}
                </span>
              </div>
            ))}
          </div>

          {/* Life areas advice */}
          <div className="card" style={{marginTop:16}}>
            <div className="card-tag">✦ Life Areas Interpretation</div>
            <div className="card-title serif">What Each Score Means</div>
            {result.areas.map(a=>(
              <div key={a.name} style={{padding:"10px 0",borderBottom:"1px solid rgba(184,134,11,0.18)",display:"flex",gap:12,alignItems:"center"}}>
                <span style={{fontSize:20,width:28}}>{a.icon}</span>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:600,color:"#1A1A1A",marginBottom:2}}>{a.name}</div>
                  <div style={{fontSize:12,color:"#6B635B"}}>
                    {a.status==="Strong"
                      ? `${a.name} is strongly supported. Current dasha activates this area positively.`
                      : a.status==="Average"
                      ? `${a.name} shows mixed results. Effort brings rewards but don't expect automatic gains.`
                      : `${a.name} needs attention. Focused remedies and effort will improve outcomes.`}
                  </div>
                </div>
                <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:24,fontWeight:700,color:a.color}}>{a.score}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── DASHAS TAB ── */}
      {activeTab==="dashas" && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"flex-start",flexWrap:"wrap",marginBottom:14}}>
            <div>
              <div className="card-tag">✦ Mahadasha - Antardasha Destiny Chart</div>
              <div className="card-title serif">Life Periods Scored</div>
              <div style={{fontSize:13,color:"#6B635B",lineHeight:1.6}}>
                View the full Mahadasha map, then open any MD to see its Antardasha sequence with start year, end year and confidence score.
              </div>
            </div>
            <div style={{display:"flex",gap:8,background:"#F5EFE3",border:"1px solid rgba(184,134,11,0.22)",borderRadius:8,padding:4}}>
              <button className={`tab ${dashaView==="md"?"active":""}`} style={{padding:"8px 12px"}} onClick={()=>setDashaView("md")}>MD Chart</button>
              <button className={`tab ${dashaView==="ad"?"active":""}`} style={{padding:"8px 12px"}} onClick={()=>setDashaView("ad")}>MD - AD Chart</button>
            </div>
          </div>

          {dashaView==="md" && (
            <div>
              {result.bands.map((b,i)=>{
                const isNow=b.startAge<=result.currentAge&&result.currentAge<b.endAge;
                const isSelected=i===selectedMdIndex;
                const bStart = toDate(b.start);
                const bEnd = toDate(b.end);
                return (
                  <button
                    key={`${b.planet}-${bStart.getTime()}-${i}`}
                    className={`dasha-item ${isNow?"active":""}`}
                    style={{
                      width:"100%",
                      textAlign:"left",
                      cursor:"pointer",
                      borderColor:isSelected?`${b.color}88`:isNow?`${b.color}55`:"rgba(184,134,11,0.22)",
                      background:isSelected?`${b.color}12`:undefined,
                    }}
                    onClick={()=>{ setSelectedMdIndex(i); setDashaView("ad"); }}
                  >
                    <div style={{width:8,height:8,borderRadius:"50%",background:isNow?b.color:"rgba(184,134,11,0.22)",flexShrink:0,
                      boxShadow:isNow?`0 0 8px ${b.color}88`:"none"}}/>
                    <span style={{fontSize:13,fontWeight:600,color:b.color,width:24}}>{PLANET_SHORT[b.planet] ?? b.planet.slice(0,2)}</span>
                    <div style={{flex:1}}>
                      <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:18,fontWeight:600,color:isNow?b.color:"#1A1A1A"}}>
                        {b.planet} Mahadasha
                      </div>
                      <div style={{fontSize:12,color:"#6B635B"}}>
                        Age {Math.round(b.startAge)} - {Math.round(b.endAge)} · {formatPeriodDate(bStart)} - {formatPeriodDate(bEnd)}
                      </div>
                      <div style={{fontSize:11,color:"#B8860B",marginTop:3,fontWeight:600}}>
                        Click to open {b.planet} MD antardasha chart
                      </div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:22,fontWeight:700,
                        color:b.score>=70?"#22c55e":b.score>=50?"#B8860B":"#ef4444"}}>{b.score}%</div>
                      {isNow&&<div style={{fontSize:10,color:"#22c55e",fontWeight:600}}>ACTIVE</div>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {dashaView==="ad" && selectedMd && adResult && (
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4}}>
                {result.bands.map((b,i)=>{
                  const bStart = toDate(b.start);
                  const bEnd = toDate(b.end);
                  return (
                    <button
                      key={`${b.planet}-${bStart.getTime()}-selector-${i}`}
                      className={`tab ${i===selectedMdIndex?"active":""}`}
                      style={{whiteSpace:"nowrap",padding:"8px 12px",borderColor:i===selectedMdIndex?`${b.color}77`:undefined}}
                      onClick={()=>setSelectedMdIndex(i)}
                    >
                      {b.planet} MD · {bStart.getFullYear()}-{bEnd.getFullYear()}
                    </button>
                  );
                })}
              </div>

              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <div style={{background:"#FFFFFF",border:"1px solid rgba(184,134,11,0.22)",borderRadius:12,padding:16,boxShadow:"0 4px 20px rgba(184,134,11,0.05)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",marginBottom:12}}>
                    <div>
                      <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:22,fontWeight:700,color:selectedMd.color}}>
                        {selectedMd.planet} Mahadasha Antardasha Flow
                      </div>
                      <div style={{fontSize:12,color:"#6B635B"}}>
                        {formatPeriodDate(selectedMd.start)} - {formatPeriodDate(selectedMd.end)} · {adResult.bands.length} sub-periods
                      </div>
                    </div>
                    <span className={`badge ${adResult.currentAD?.tone==="support"?"badge-green":adResult.currentAD?.tone==="caution"?"badge-red":"badge-gold"}`}>
                      Current AD: {adResult.currentAD?.adPlanet ?? "Not active"}
                    </span>
                  </div>
                  <AntardashaFlowCanvas selectedMd={selectedMd} adResult={adResult} />
                </div>

                <div className="card" style={{padding:16}}>
                  <div className="card-tag">✦ AD Intelligence</div>
                  <div className="card-title serif" style={{fontSize:22}}>{adResult.mdPlanet} MD</div>
                  <div style={{fontSize:14,color:"#3D3834",lineHeight:1.7,marginBottom:12}}>{adResult.summary}</div>
                  {adResult.actionPlan.slice(0,3).map((line,i)=>(
                    <div key={i} style={{fontSize:13,color:"#3D3834",lineHeight:1.65,padding:"8px 0",borderTop:"1px solid rgba(184,134,11,0.18)"}}>
                      {i+1}. {line}
                    </div>
                  ))}
                </div>
              </div>

              {(() => {
                const groups: Record<string, typeof adResult.bands> = {};
                adResult.bands.forEach((band) => {
                  const key = band.navtara?.taraName ?? "Unknown";
                  groups[key] = [...(groups[key] ?? []), band];
                });
                const orderedTara = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha", "Mitra", "Parama Mitra"];
                const taraNames = [
                  ...orderedTara.filter((name) => groups[name]?.length),
                  ...Object.keys(groups).filter((name) => !orderedTara.includes(name)),
                ];

                return (
                  <div className="card" style={{padding:16}}>
                    <div className="card-tag">✦ Navtara Map</div>
                    <div className="card-title serif" style={{fontSize:22}}>Which Planet Is Which Tara?</div>
                    <div style={{fontSize:13,color:"#6B635B",lineHeight:1.6,marginBottom:12}}>
                      This shows how the Antardasha planets behave from your birth Moon nakshatra. Kshema and Sampat support stability and resources; Janma is personal and intense; Vipat, Pratyari and Vadha need more caution.
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:10}}>
                      {taraNames.map((taraName) => {
                        const items = groups[taraName] ?? [];
                        const sample = items[0];
                        const isSupport = ["Sampat", "Kshema", "Sadhaka", "Mitra", "Parama Mitra"].includes(taraName);
                        const isCaution = ["Vipat", "Pratyari", "Vadha"].includes(taraName);
                        return (
                          <div
                            key={`${selectedMd.planet}-${taraName}-navtara`}
                            style={{
                              border:"1px solid",
                              borderColor:isSupport?"rgba(34,197,94,0.3)":isCaution?"rgba(239,68,68,0.3)":"rgba(184,134,11,0.3)",
                              background:isSupport?"rgba(34,197,94,0.06)":isCaution?"rgba(239,68,68,0.06)":"rgba(184,134,11,0.06)",
                              borderRadius:10,
                              padding:12,
                            }}
                          >
                            <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",marginBottom:6}}>
                              <div style={{fontSize:13,fontWeight:800,color:sample?.navtara?.color ?? "#B8860B"}}>
                                {sample?.navtara?.icon ?? "✦"} {taraName}
                              </div>
                              <span style={{fontSize:10,color:isSupport?"#0f6b36":isCaution?"#b91c1c":"#B8860B",fontWeight:800}}>
                                {isSupport ? "Support" : isCaution ? "Caution" : "Intense"}
                              </span>
                            </div>
                            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                              {items.map((item, idx) => {
                                const iStart = toDate(item.start);
                                return (
                                  <span
                                    key={`${item.adPlanet}-${iStart.getTime()}-${taraName}-${idx}`}
                                    style={{fontSize:11,fontWeight:700,color:item.color,background:"#FFFFFF",border:"1px solid rgba(184,134,11,0.22)",borderRadius:999,padding:"4px 8px"}}
                                    title={`${selectedMd.planet}/${item.adPlanet}: ${formatPeriodDate(item.start)} - ${formatPeriodDate(item.end)}`}
                                  >
                                    {item.adPlanet}
                                  </span>
                                );
                              })}
                            </div>
                            <div style={{fontSize:11,color:"#6B635B",lineHeight:1.5,marginTop:8}}>
                              {sample?.navtara?.quality ?? "Tara quality unavailable"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:10}}>
                {adResult.bands.map((band, bIdx)=> {
                  const bStart = toDate(band.start);
                  const bEnd = toDate(band.end);
                  const isCurrent = bStart <= new Date() && new Date() < bEnd;
                  return (
                    <div key={`${band.adPlanet}-${bStart.getTime()}-card-${bIdx}`} className="card" style={{padding:14,borderColor:isCurrent?`${band.color}88`:"rgba(184,134,11,0.22)"}}>
                      <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",marginBottom:8}}>
                        <div>
                          <div style={{fontSize:11,color:"#6B635B",textTransform:"uppercase",letterSpacing:1,fontWeight:700}}>
                            {selectedMd.planet} / {band.adPlanet}
                          </div>
                          <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:20,fontWeight:700,color:band.color}}>
                            {band.adPlanet} Antardasha
                          </div>
                        </div>
                        <div style={{fontFamily:"Cormorant Garamond,serif",fontSize:26,fontWeight:700,color:band.score>=70?"#0f6b36":band.score>=50?"#B8860B":"#b91c1c"}}>
                          {band.score}
                        </div>
                      </div>
                      <div style={{fontSize:12,color:"#6B635B",marginBottom:8}}>
                        {formatPeriodDate(band.start)} - {formatPeriodDate(band.end)} · {band.yrs} yrs
                      </div>
                      <div className="bar-track" style={{marginBottom:8}}>
                        <div className="bar-fill" style={{width:`${band.score}%`,background:band.color}}/>
                      </div>
                      <div style={{fontSize:12,color:"#3D3834",lineHeight:1.6}}>
                        {band.navtara?.icon} {band.navtara?.taraName} · {band.functionalRole}
                      </div>
                      {isCurrent && <div style={{fontSize:11,color:"#0f6b36",fontWeight:700,marginTop:8}}>ACTIVE NOW</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Deep Clinical Predictive Intelligence Dossier ── */}
      {chart && (
        <div style={{ marginTop: 32 }}>
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 24, fontWeight: 700, color: "#1A1A1A", margin: 0 }}>
              🧬 Clinical Predictive Intelligence & Karmic Circuitry (नाड़ी सूत्र)
            </h2>
            <p style={{ fontSize: 13, color: "#6B635B", margin: "4px 0 0" }}>
              नाड़ी एवं पराशरी परंपरा के 5 सूक्ष्म गणितीय इंजन: नीच ग्रहों का जेनित काल, D10 कार्यक्षेत्र, आरोग्य तिथि, 12वें भाव की गुप्त संपदा और ट्रेडिंग रिस्क सुरक्षा।
            </p>
          </div>
          <ClinicalPredictiveDossier chart={chart} defaultSection="all" />
        </div>
      )}
      </PremiumFeature>
    </div>
  );
}
