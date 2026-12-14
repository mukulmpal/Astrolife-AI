"use client";

import { useEffect, useState } from 'react';
import styles from './cosmos.module.css';

interface TwinMatch {
  id: number;
  name: string;
  profession: string | null;
  rating: string | null;
  score: number;
  reasons: string[];
}

interface Props {
  lagna?: string;
  moonSign?: string;
  moonNakshatra?: string;
  onInspect: (personId: number) => void;
}

export function CosmicTwinsPanel(props: Props) {
  const { lagna, moonSign, moonNakshatra } = props;
  if (!lagna && !moonNakshatra && !moonSign) return null;
  return <TwinsResults key={JSON.stringify([lagna, moonSign, moonNakshatra])} {...props} />;
}

function TwinsResults({
  lagna,
  moonSign,
  moonNakshatra,
  onInspect,
}: Props) {
  const [twins, setTwins] = useState<TwinMatch[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();


    fetch('/api/astro-bank/twins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        lagna,
        moonSign,
        moonNakshatra,
        confidence: 'AA_A',
      }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load cosmic twins.');
        if (!controller.signal.aborted) setTwins(d.twins ?? []);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Unable to find twins.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });

    return () => controller.abort();
  }, [lagna, moonSign, moonNakshatra]);

  return (
    <div className={styles.panel}>
      <div className={styles.eyebrow}>✦ YOUR COSMIC TWINS (17K ASTROBANK)</div>

      {busy && <p className={styles.note}>Scanning 17k charts for your match…</p>}
      {error && (
        <p role="alert" className={styles.note}>
          {error}
        </p>
      )}

      {!busy && !error && twins.length === 0 && (
        <p className={styles.note}>No close AA/A matches found for this chart yet.</p>
      )}

      {!busy && twins.length > 0 && (
        <div className={styles.connections}>
          {twins.map((t) => (
            <button key={t.id} onClick={() => onInspect(t.id)}>
              <span className={styles.gold}>
                {t.name} · {t.score}% match
              </span>
              <small>
                {t.profession || 'Notable profile'}
                {t.rating ? ` (${t.rating})` : ''} — {t.reasons.join(' · ')}
              </small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
