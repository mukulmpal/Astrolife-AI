"use client";

import {
  CONFIDENCE_OPTIONS,
  YOGA_PRESETS,
  type ConfidenceTier,
  type ResearchStats,
  type YogaId,
} from './yogas';
import styles from './cosmos.module.css';

interface Props {
  confidence: ConfidenceTier;
  onConfidenceChange: (tier: ConfidenceTier) => void;
  activeYoga: YogaId | '';
  onYogaChange: (yoga: YogaId | '') => void;
  stats: ResearchStats | null;
  busy: boolean;
}

export function ResearchFiltersPanel({
  confidence,
  onConfidenceChange,
  activeYoga,
  onYogaChange,
  stats,
  busy,
}: Props) {
  const selectedPreset = YOGA_PRESETS.find((y) => y.id === activeYoga);
  const showTimeWarning =
    selectedPreset?.requiresExactTime &&
    (confidence === 'AA_A_B' || confidence === 'ALL');

  return (
    <>
      <div className={styles.panel}>
        <div className={styles.eyebrow}>DATA CONFIDENCE (RODDEN RATING)</div>
        <div className={styles.segmented} role="group" aria-label="Confidence filter">
          {CONFIDENCE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={confidence === opt.id}
              title={opt.hint}
              onClick={() => onConfidenceChange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className={styles.note}>
          {CONFIDENCE_OPTIONS.find((o) => o.id === confidence)?.hint}
        </p>
        {showTimeWarning && (
          <p role="status" className={styles.warning}>
            ⚠ {selectedPreset.name} depends on Lagna/Houses. For accurate results,{' '}
            <button
              type="button"
              className={styles.inlineLink}
              onClick={() => onConfidenceChange('AA_A')}
            >
              switch to AA + A
            </button>
            .
          </p>
        )}
      </div>

      <div className={styles.panel}>
        <div className={styles.eyebrow}>CLASSIC YOGA EXPLORER</div>
        <div className={styles.chipGrid}>
          {YOGA_PRESETS.map((y) => {
            const isActive = activeYoga === y.id;
            return (
              <button
                key={y.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onYogaChange(isActive ? '' : y.id)}
              >
                {y.name}
              </button>
            );
          })}
        </div>

        {selectedPreset && (
          <div className={styles.note}>
            <p className={styles.gold}>{selectedPreset.summary}</p>
            {!busy && stats && (
              <>
                <p>
                  <strong>{stats.total.toLocaleString()}</strong> /{' '}
                  {stats.datasetTotal.toLocaleString()} charts ({stats.prevalencePct}%)
                </p>
                {stats.topProfessions.length > 0 && (
                  <div className={styles.liftList}>
                    {stats.topProfessions.slice(0, 3).map((prof) => (
                      <span key={prof.name} className={styles.liftBadge}>
                        {prof.name} · <strong>{prof.lift.toFixed(1)}x</strong>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
