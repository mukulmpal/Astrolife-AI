"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  buildCosmos,
  COLORS,
  fromD9Chart,
  planetSign,
  SIGNS,
  toChartPayload,
  type GraphNode,
  type Kind,
  type CosmosChart,
  type BankPerson,
} from './graph';
import { ResearchFiltersPanel } from './ResearchControls';
import { CosmicTwinsPanel } from './CosmicTwinsPanel';
import { AstroInsightsPanel } from './AstroInsightsPanel';
import { buildD9Chart, computeDrishtiBeams, type PlanetName } from '@/lib/vedicEngine';
import type { ConfidenceTier, HighlightArc, ResearchStats, YogaId } from './yogas';
import styles from './cosmos.module.css';

const Scene = dynamic(() => import('./CosmosScene'), {
  ssr: false,
  loading: () => <div className={styles.loading}>Opening the observatory…</div>,
});

const KINDS: Kind[] = ['rashi', 'nakshatra', 'graha', 'pada', 'house', 'person'];

const NAMES: Record<Kind, string> = {
  rashi: 'Rashis',
  nakshatra: 'Nakshatras',
  graha: 'Grahas',
  pada: 'Padas',
  house: 'Houses',
  person: 'AstroBank profiles',
};

type Mode = 'learn' | 'chart' | 'research';

interface SavedChart {
  id: string;
  name: string;
  chart_payload?: CosmosChart;
}

interface Transit {
  planet: string;
  signNum: number;
  sign: string;
  nakshatra: string;
  pada: number;
}

export default function VedicCosmos({ onResearch }: { onResearch?: () => void }) {
  const [chart, setChart] = useState<CosmosChart | null>(null);
  const [saved, setSaved] = useState<SavedChart[]>([]);
  const [chartId, setChartId] = useState('');
  const [mode, setMode] = useState<Mode>('learn');

  const [selected, setSelected] = useState<string | null>(null);
  const [edge, setEdge] = useState<number | null>(null);
  const [layers, setLayers] = useState<Kind[]>(KINDS);
  const [focus, setFocus] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [reset, setReset] = useState(0);

  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<BankPerson[]>([]);
  const [total, setTotal] = useState(0);
  const [pattern, setPattern] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [accountMessage, setAccountMessage] = useState('');
  const [chartBusy, setChartBusy] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [showTransits, setShowTransits] = useState(false);
  const [transits, setTransits] = useState<Transit[]>([]);
  const [transitsBusy, setTransitsBusy] = useState(false);
  const [transitsError, setTransitsError] = useState('');

  const [synastryA, setSynastryA] = useState('');
  const [synastryB, setSynastryB] = useState('');

  const [confidence, setConfidence] = useState<ConfidenceTier>('AA_A');
  const [activeYoga, setActiveYoga] = useState<YogaId | ''>('');
  const [researchStats, setResearchStats] = useState<ResearchStats | null>(null);
  const [highlightArcs, setHighlightArcs] = useState<HighlightArc[]>([]);
  const [isD9, setIsD9] = useState(false);
  const [showDrishti, setShowDrishti] = useState(false);
  const [compareNakshatras, setCompareNakshatras] = useState<{ gold: string[]; cyan: string[] }>({ gold: [], cyan: [] });

  const shell = useRef<HTMLDivElement>(null);

  const natal = useMemo(() => chart ? toChartPayload(chart) : null, [chart]);
  const d9Info = useMemo(() => {
    if (!natal || natal.lagnaLongitude === undefined) return null;
    const placements = Object.values(natal.planets);
    if (!placements.length || placements.some(p => p.longitude === undefined)) return null;
    return buildD9Chart(natal);
  }, [natal]);
  const activeD9 = isD9 ? d9Info?.d9 : undefined;
  const activePayload = activeD9 ?? natal;
  const activeChart = useMemo(() => activeD9 ? fromD9Chart(activeD9) : chart, [activeD9, chart]);

  const graph = useMemo(
    () => buildCosmos(mode === 'chart' ? activeChart : null, mode === 'research' ? people : []),
    [activeChart, mode, people]
  );

  const selectedPlanet = useMemo<PlanetName | null>(
    () => (selected?.startsWith('g:') ? (selected.slice(2) as PlanetName) : null),
    [selected]
  );

  const drishtiBeams = useMemo(
    () => (mode === 'chart' && activePayload && showDrishti ? computeDrishtiBeams(activePayload, selectedPlanet) : []),
    [activePayload, mode, selectedPlanet, showDrishti]
  );

  const { compareAIds, compareBIds } = useMemo(() => {
    const gS = new Set(compareNakshatras.gold.map((s) => s.toLowerCase()));
    const cS = new Set(compareNakshatras.cyan.map((s) => s.toLowerCase()));
    const a = new Set<string>(), b = new Set<string>();
    for (const n of graph.nodes) {
      if (n.kind !== 'nakshatra') continue;
      if (gS.has(n.label.toLowerCase())) a.add(n.id);
      if (cS.has(n.label.toLowerCase())) b.add(n.id);
    }
    return { compareAIds: a, compareBIds: b };
  }, [compareNakshatras, graph.nodes]);

  const nodesById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes]
  );

  const countsByKind = useMemo(() => {
    const counts: Record<Kind, number> = {
      rashi: 0,
      nakshatra: 0,
      graha: 0,
      pada: 0,
      house: 0,
      person: 0,
    };
    for (const n of graph.nodes) {
      counts[n.kind] += 1;
    }
    return counts;
  }, [graph.nodes]);

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return graph.nodes;
    return graph.nodes.filter((n) => n.label.toLowerCase().includes(q));
  }, [graph.nodes, query]);

  const node = selected ? nodesById.get(selected) : undefined;
  const connection = edge === null ? null : graph.edges[edge];

  const related = useMemo(() => {
    if (!selected) return [];
    const list: { edgeIndex: number; reason: string; other: GraphNode | undefined }[] = [];
    graph.edges.forEach((e, index) => {
      if (e.source === selected || e.target === selected) {
        const otherId = e.source === selected ? e.target : e.source;
        list.push({ edgeIndex: index, reason: e.reason, other: nodesById.get(otherId) });
      }
    });
    return list;
  }, [graph.edges, nodesById, selected]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setRotating(!motion.matches);
    const timer = window.setTimeout(sync, 0);
    motion.addEventListener('change', sync);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (mode !== 'chart') return;
    const controller = new AbortController();

    fetch('/api/charts', { signal: controller.signal, cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          setAccountMessage('Sign in to explore your saved charts.');
          return;
        }
        if (!r.ok) throw new Error('Saved charts could not be loaded.');
        const d = await r.json();
        const charts = d.charts ?? [];
        setSaved(charts);
        setAccountMessage(
          charts.length ? '' : 'No saved charts yet. Save a chart from your dashboard.'
        );
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setAccountMessage(e.message);
      });

    return () => controller.abort();
  }, [mode]);

  useEffect(() => {
    if (mode !== 'research') return;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setSynastryA('');
      setSynastryB('');
      setBusy(true);
      setError('');
      setPeople([]);
      try {
        const params = new URLSearchParams({ confidence, limit: '800' });
        if (activeYoga) params.set('yoga', activeYoga);
        if (pattern) params.set('pattern', pattern);
        if (search.trim()) params.set('search', search.trim());

        const r = await fetch(`/api/astro-bank/visualize?${params}`, {
          signal: controller.signal,
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Research data could not be loaded.');
        if (!controller.signal.aborted) {
          setPeople(d.people ?? []);
          setTotal(d.stats?.total ?? 0);
          setResearchStats(d.stats ?? null);
          setHighlightArcs(d.highlightArcs ?? []);
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Research request failed.');
          setTotal(0);
        }
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mode, confidence, activeYoga, pattern, search]);

  useEffect(() => {
    const onFullscreenChange = () =>
      setFullscreen(document.fullscreenElement === shell.current);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!showTransits || transits.length > 0) return;
    const controller = new AbortController();

    fetch('/api/astro-bank/visualize?liveTransits=1', { signal: controller.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Live transits could not be loaded.');
        if (!controller.signal.aborted && Array.isArray(d.transits)) {
          setTransits(d.transits);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setTransitsError(e instanceof Error ? e.message : 'Unable to load live transits.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setTransitsBusy(false);
      });

    return () => controller.abort();
  }, [showTransits, transits.length]);

  const personA = useMemo(
    () => people.find((p) => String(p.id) === synastryA),
    [people, synastryA]
  );
  const personB = useMemo(
    () => people.find((p) => String(p.id) === synastryB),
    [people, synastryB]
  );

  const choose = (id: string) => {
    setSelected(id);
    setEdge(null);
    const targetNode = nodesById.get(id);
    if (targetNode) {
      setLayers((prev) =>
        prev.includes(targetNode.kind) ? prev : [...prev, targetNode.kind]
      );
    }
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    setEdge(null);
    setSelected(null);
    setFocus(false);
  };

  const selectChart = (id: string) => {
    setChartId(id);
    setChart(null);
    setError('');
    setEdge(null);

    if (!id) {
      setSelected(null);
      return;
    }

    const c = saved.find((s) => s.id === id)?.chart_payload;
    if (
      c &&
      Number.isInteger(c.lagnaNum) &&
      c.lagnaNum >= 0 &&
      c.lagnaNum < 12 &&
      c.planets
    ) {
      setChart(c);
      setSelected('h:1');
    } else {
      setSelected(null);
      setError(
        'This saved chart has no calculated placements. Open and recalculate it from Saved Charts first.'
      );
    }
  };

  const inspect = async (id: number) => {
    setChartBusy(true);
    setError('');
    try {
      const r = await fetch(`/api/astro-bank/visualize?inspectId=${id}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Chart could not be loaded.');
      setChart({ ...d, name: people.find((p) => p.id === id)?.name });
      setChartId('');
      changeMode('chart');
      setSelected('h:1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chart unavailable.');
    } finally {
      setChartBusy(false);
    }
  };

  const toggleFullscreen = () => {
    setError('');
    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : shell.current?.requestFullscreen();
    task?.catch(() => setError('Fullscreen is unavailable in this browser.'));
  };

  return (
    <div className={styles.shell} ref={shell}>
      <div className={styles.stage}>
        <Scene
          graph={graph}
          layers={layers}
          selected={selected}
          focus={focus}
          rotating={rotating}
          reset={reset}
          highlightArcs={mode === 'research' ? highlightArcs : []}
          drishtiBeams={drishtiBeams}
          showDrishti={showDrishti}
          compareAIds={compareAIds}
          compareBIds={compareBIds}
          onSelect={choose}
          onEdge={(i) => setEdge(i)}
        />
      </div>

      <div className={styles.top}>
        <div>
          <div className={styles.eyebrow}>ASTROLIFE / THE OBSERVATORY</div>
          <h1>
            Vedic Cosmos<span>Explore the connections.</span>
          </h1>
          <p>12 rashis · 27 nakshatras · 108 padas · 9 grahas</p>
        </div>

        <div className={styles.topActions}>
          <button
            aria-pressed={showTransits}
            onClick={() => {
              setTransitsBusy(!showTransits && transits.length === 0);
              setTransitsError('');
              setShowTransits(!showTransits);
            }}
          >
            🪐 {showTransits ? 'Hide Gochar' : 'Live Gochar'}
          </button>
          <button onClick={toggleFullscreen}>
            {fullscreen ? 'Exit fullscreen' : '⤢ Fullscreen'}
          </button>
          {onResearch && (
            <button onClick={onResearch}>🌍 Research &amp; 3D Earth ↗</button>
          )}
        </div>
      </div>

      <nav className={styles.tabs} aria-label="Cosmos mode">
        {(['learn', 'chart', 'research'] as const).map((m) => (
          <button key={m} aria-pressed={mode === m} onClick={() => changeMode(m)}>
            {m === 'learn'
              ? '01  Learn the cosmos'
              : m === 'chart'
                ? '02  My chart'
                : '03  AstroBank'}
          </button>
        ))}
      </nav>

      <aside className={styles.left}>
        <div className={styles.panel}>
          <div className={styles.eyebrow}>VISIBLE LAYERS</div>
          {KINDS.map((k) => (
            <label className={styles.layer} key={k}>
              <span style={{ color: COLORS[k] }}>●</span>
              <span>{NAMES[k]}</span>
              <small>{countsByKind[k]}</small>
              <input
                aria-label={`Show ${NAMES[k]}`}
                type="checkbox"
                checked={layers.includes(k)}
                onChange={() =>
                  setLayers((v) =>
                    v.includes(k) ? v.filter((x) => x !== k) : [...v, k]
                  )
                }
              />
            </label>
          ))}
          <p className={styles.note}>
            Map positions show relationships. Stars and orbit guides are decorative.
          </p>
        </div>

        <details className={styles.panel}>
          <summary>Explore all nodes</summary>
          <input
            className={styles.input}
            placeholder="Find a planet, rashi, nakshatra…"
            aria-label="Find a node"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className={styles.nodeList}>
            {filteredNodes.map((n) => (
              <button
                key={n.id}
                aria-pressed={selected === n.id}
                onClick={() => choose(n.id)}
              >
                <i style={{ background: COLORS[n.kind] }} />
                {n.label}
              </button>
            ))}
          </div>
        </details>
      </aside>

      <aside className={styles.right}>
        {mode === 'chart' && (
          <div className={styles.panel}>
            <div className={styles.eyebrow}>SELECT A SAVED CHART</div>
            <select
              className={styles.input}
              aria-label="Saved chart"
              value={chartId}
              onChange={(e) => selectChart(e.target.value)}
            >
              <option value="">Choose a name…</option>
              {saved.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {chart && (
              <p className={styles.gold}>
                {chart.name || 'Selected chart'} · {activeD9 ? 'D9' : 'D1'} / whole-sign houses
              </p>
            )}
            {accountMessage && (
              <p className={styles.note}>
                {accountMessage}{' '}
                <a href="/dashboard/saved-charts">Saved charts ↗</a>
              </p>
            )}
          </div>
        )}

        {mode === 'chart' && chart && (
          <CosmicTwinsPanel
            lagna={chart.lagnaRashi || SIGNS[chart.lagnaNum]}
            moonSign={planetSign(chart.planets.Moon)}
            moonNakshatra={chart.planets?.Moon?.nakshatra}
            onInspect={(id) => void inspect(id)}
          />
        )}

        {mode === 'research' && (
          <ResearchFiltersPanel
            confidence={confidence}
            onConfidenceChange={setConfidence}
            activeYoga={activeYoga}
            onYogaChange={setActiveYoga}
            stats={researchStats}
            busy={busy}
          />
        )}

        {(mode === 'chart' || mode === 'research') && (
          <AstroInsightsPanel
            chart={mode === 'chart' ? natal : null}
            d9Info={mode === 'chart' ? d9Info : null}
            transits={transits}
            isD9={!!activeD9}
            onToggleD9={setIsD9}
            showDrishti={showDrishti}
            onToggleDrishti={setShowDrishti}
            onCompareHighlight={(gold, cyan) => setCompareNakshatras({ gold, cyan })}
          />
        )}

        {mode === 'research' && (
          <div className={styles.panel}>
            <div className={styles.eyebrow}>ASTROBANK / EXPLORE</div>
            <input
              className={styles.input}
              aria-label="Search AstroBank"
              placeholder="Name, birthplace or profession"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <p className={styles.gold}>
              {busy ? 'Loading profiles…' : `${total.toLocaleString()} matching records`}
            </p>
            <p className={styles.note}>
              Showing the first {people.length} profiles (up to 800) with the existing
              Exact confidence classification. This is a browsing sample, not a
              representative statistical sample. Connections show indexed Moon nakshatra.
            </p>
            {pattern && (
              <button
                onClick={() => {
                  setPattern('');
                  setSelected(null);
                  setEdge(null);
                }}
              >
                Clear {pattern} ×
              </button>
            )}
          </div>
        )}

        {showTransits && (
          <div className={styles.panel}>
            <div className={styles.eyebrow}>LIVE GOCHAR (TODAY&apos;S TRANSITS)</div>
            {transitsBusy && <p className={styles.note}>Loading live transits…</p>}
            {transitsError && (
              <p role="alert" className={styles.note}>
                {transitsError}
              </p>
            )}
            {!transitsBusy && !transitsError && (
              <div className={styles.connections}>
                {transits.map((t) => (
                  <button key={t.planet} onClick={() => choose(`g:${t.planet}`)}>
                    <span className={styles.gold}>{t.planet}</span> · {t.sign}
                    <small>
                      {t.nakshatra} Pada {t.pada} — Click to highlight strings
                    </small>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'research' && people.length >= 2 && (
          <div className={styles.panel}>
            <div className={styles.eyebrow}>💞 SYNASTRY RESONANCE</div>
            <select
              className={styles.input}
              aria-label="Chart A"
              value={synastryA}
              onChange={(e) => setSynastryA(e.target.value)}
            >
              <option value="">Select Chart A…</option>
              {people.slice(0, 60).map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              className={styles.input}
              aria-label="Chart B"
              value={synastryB}
              onChange={(e) => setSynastryB(e.target.value)}
            >
              <option value="">Select Chart B…</option>
              {people.slice(0, 60).map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
            {personA && personB && (
              <div className={styles.note}>
                <p className={styles.gold}>
                  {personA.moonNakshatra && personA.moonNakshatra === personB.moonNakshatra
                    ? '✦ Same Janma Nakshatra Resonance!'
                    : 'Nakshatra Pair'}
                  : {personA.moonNakshatra || '?'} ↔ {personB.moonNakshatra || '?'}
                </p>
                <p>
                  Lagna: {personA.lagna || '?'} ↔ {personB.lagna || '?'} · Rashi:{' '}
                  {personA.moonSign || '?'} ↔ {personB.moonSign || '?'}
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className={styles.panel}>
            {error}
          </div>
        )}

        <div className={styles.panel}>
          <div className={styles.eyebrow}>
            {connection ? 'CONNECTION EXPLAINED' : node ? NAMES[node.kind] : 'DISCOVER'}
          </div>
          <h2>
            {connection ? 'Why these are connected' : node?.label ?? 'Select a point'}
          </h2>
          <p>
            {connection?.reason ??
              node?.subtitle ??
              'Click a luminous point to explore its relationships.'}
          </p>

          {!node && !connection && (
            <div className={styles.connections}>
              <button onClick={() => choose('n:3')}>Explore Rohini →</button>
              <button onClick={() => choose('g:Jupiter')}>
                Follow Jupiter’s connections →
              </button>
              <button onClick={() => choose('r:4')}>Discover Leo / Simha →</button>
            </div>
          )}

          {!connection && node && (
            <>
              <div className={styles.divider} />
              <div className={styles.eyebrow}>
                {related.length} DIRECT CONNECTIONS
              </div>
              <div className={styles.connections}>
                {related.map(({ edgeIndex, reason, other }) => (
                  <button key={edgeIndex} onClick={() => setEdge(edgeIndex)}>
                    <span style={{ color: other ? COLORS[other.kind] : undefined }}>
                      ↗ {other?.label}
                    </span>
                    <small>{reason}</small>
                  </button>
                ))}
              </div>

              {node.pattern && (
                <button
                  className={styles.primary}
                  onClick={() => {
                    changeMode('research');
                    setPattern(node.pattern!);
                  }}
                >
                  Find matching AstroBank profiles →
                </button>
              )}

              {node.personId !== undefined && (
                <button
                  className={styles.primary}
                  disabled={chartBusy}
                  onClick={() => void inspect(node.personId!)}
                >
                  {chartBusy ? 'Opening…' : 'Explore this D1 chart →'}
                </button>
              )}
            </>
          )}

          {connection && (
            <button onClick={() => setEdge(null)}>← Back to node</button>
          )}
        </div>
      </aside>

      <div className={styles.bottom}>
        <div className={styles.controls}>
          <button aria-pressed={focus} onClick={() => setFocus((v) => !v)}>
            ◎ {focus ? 'Focus on' : 'Focus'}
          </button>
          <button aria-pressed={rotating} onClick={() => setRotating((v) => !v)}>
            {rotating ? 'Ⅱ Pause' : '↻ Auto orbit'}
          </button>
          <button
            onClick={() => {
              setFocus(false);
              setReset((v) => v + 1);
            }}
          >
            ⌂ Whole map
          </button>
        </div>
        <p>Drag to orbit · scroll / pinch to zoom · click a point or string</p>
      </div>
    </div>
  );
}
