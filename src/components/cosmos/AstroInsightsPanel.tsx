"use client";

import { useMemo, useState } from 'react';
import {
  type buildD9Chart,
  computeGocharOverlay,
  type ChartPayload,
} from '@/lib/vedicEngine';
import styles from './cosmos.module.css';

interface Props {
  chart: ChartPayload | null;
  d9Info: ReturnType<typeof buildD9Chart> | null;
  transits: { planet: string; signNum: number }[];
  isD9: boolean;
  onToggleD9: (v: boolean) => void;
  showDrishti: boolean;
  onToggleDrishti: (v: boolean) => void;
  onCompareHighlight: (goldNakshatras: string[], cyanNakshatras: string[]) => void;
}

export function AstroInsightsPanel({
  chart,
  d9Info,
  transits,
  isD9,
  onToggleD9,
  showDrishti,
  onToggleDrishti,
  onCompareHighlight,
}: Props) {
  const [rarity, setRarity] = useState<{ rarityPct: number; exactMatches: number; totalChecked: number } | null>(null);
  const [profA, setProfA] = useState('Politician');
  const [profB, setProfB] = useState('Scientist');
  const [busy, setBusy] = useState(false);

  const gochar = useMemo(() => {
    const moonSign = chart?.planets?.Moon?.rashiNum;
    if (moonSign === undefined || transits.length === 0) return null;
    return computeGocharOverlay(moonSign, transits);
  }, [chart, transits]);

  const checkRarity = async () => {
    if (!chart) return;
    setBusy(true);
    try {
      const r = await fetch('/api/astro-bank/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rarity',
          lagna: String(chart.lagnaNum),
          moonSign: String(chart.planets.Moon?.rashiNum ?? ''),
        }),
      });
      const d = await r.json();
      if (r.ok) setRarity(d);
    } finally {
      setBusy(false);
    }
  };

  const runComparison = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/astro-bank/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'compare_professions', profA, profB }),
      });
      const d = await r.json();
      if (r.ok) {
        onCompareHighlight(
          (d.groupA ?? []).map((x: { nakshatra: string }) => x.nakshatra),
          (d.groupB ?? []).map((x: { nakshatra: string }) => x.nakshatra)
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const exportCosmicCard = () => {
    if (!chart) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1100;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 900, 1100);
    grad.addColorStop(0, '#070b19');
    grad.addColorStop(1, '#131c38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 1100);

    ctx.strokeStyle = '#eac572';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 828, 1028);

    ctx.fillStyle = '#eac572';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('ASTROLIFE · VEDIC COSMOS', 72, 105);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText(chart.name || 'My Vedic Chart', 72, 175);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(`Vargottama Planets: ${d9Info?.vargottama.join(', ') || 'None'}`, 72, 245);

    if (rarity) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 28px system-ui, sans-serif';
      ctx.fillText(`Cosmic Rarity: Found in ${rarity.rarityPct}% of AA/A charts`, 72, 315);
    }

    if (gochar) {
      ctx.fillStyle = '#f6d98c';
      ctx.font = '24px system-ui, sans-serif';
      gochar.summary.forEach((line, idx) => {
        ctx.fillText(`• ${line}`, 72, 390 + idx * 42);
      });
    }

    const link = document.createElement('a');
    link.download = `${(chart.name || 'vedic-cosmos').toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className={styles.panel}>
      <div className={styles.eyebrow}>JYOTISH LAB &amp; 17K INSIGHTS</div>

      {chart && (
        <div className={styles.segmented}>
          <button type="button" disabled={!d9Info} aria-pressed={isD9} onClick={() => onToggleD9(!isD9)}>
            {!d9Info ? 'D9 needs chart longitudes' : isD9 ? '✦ D9 Navamsa' : 'D1 → D9 Morph'}
          </button>
          <button type="button" aria-pressed={showDrishti} onClick={() => onToggleDrishti(!showDrishti)}>
            {showDrishti ? '⚡ Drishti On' : 'Drishti Beams'}
          </button>
        </div>
      )}

      {chart && d9Info && d9Info.vargottama.length > 0 && (
        <p className={styles.gold}>✦ Vargottama: {d9Info.vargottama.join(', ')}</p>
      )}

      {gochar && (
        <div className={styles.note}>
          <strong className={styles.gold}>Live Gochar Status:</strong>
          {gochar.summary.map((s) => (
            <div key={s}>• {s}</div>
          ))}
        </div>
      )}

      {chart && (
        <div className={styles.connections}>
          <button type="button" disabled={busy} onClick={() => void checkRarity()}>
            {rarity
              ? `Rarity: ${rarity.rarityPct}% (${rarity.exactMatches}/${rarity.totalChecked})`
              : '✦ Check How Rare My Chart Is'}
          </button>
          <button type="button" onClick={exportCosmicCard}>
            ↓ Download Cosmic Card (PNG)
          </button>
        </div>
      )}

      <div className={styles.divider} />
      <div className={styles.eyebrow}>COMPARE TWO FIELDS (GOLD VS CYAN)</div>
      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
        <input
          className={styles.input}
          value={profA}
          onChange={(e) => setProfA(e.target.value)}
          placeholder="Gold (e.g. Actor)"
        />
        <input
          className={styles.input}
          value={profB}
          onChange={(e) => setProfB(e.target.value)}
          placeholder="Cyan (e.g. Scientist)"
        />
      </div>
      <button
        type="button"
        className={styles.primary}
        disabled={busy}
        onClick={() => void runComparison()}
      >
        {busy ? 'Comparing 17k…' : 'Highlight in 3D →'}
      </button>
    </div>
  );
}
