"use client";

import React, { useCallback, useMemo, useSyncExternalStore } from "react";
import { computeRemedyStreak, toLocalDateKey } from "@/lib/remedies/remedy-streak";

export interface DailyRemedyHabit {
  id: string;
  planet: string;
  action: string;
  timing: string;
}

interface RemedyStreakTrackerProps {
  chartKey: string;
  dashaActive: string;
  habits: DailyRemedyHabit[];
}

const SERVER_SNAPSHOT = "__server_snapshot__";
const EMPTY_SNAPSHOT = "__empty_snapshot__";

function subscribeToEntries(storageKey: string, onStoreChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onStoreChange();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener("astrolife:remedy-streak-change", onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("astrolife:remedy-streak-change", onStoreChange);
  };
}

export function RemedyStreakTracker({ chartKey, dashaActive, habits }: RemedyStreakTrackerProps) {
  const storageKey = `astrolife_remedy_streak_v1_${chartKey || "default"}`;
  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeToEntries(storageKey, onStoreChange),
    [storageKey]
  );
  const getSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(storageKey) ?? EMPTY_SNAPSHOT;
    } catch {
      return EMPTY_SNAPSHOT;
    }
  }, [storageKey]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const hydrated = snapshot !== SERVER_SNAPSHOT;
  const entriesByDate = useMemo<Record<string, string[]>>(() => {
    if (snapshot === SERVER_SNAPSHOT || snapshot === EMPTY_SNAPSHOT) return {};
    try {
      const parsed: unknown = JSON.parse(snapshot);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed as Record<string, string[]>
        : {};
    } catch {
      return {};
    }
  }, [snapshot]);

  const todayKey = toLocalDateKey();
  const streak = useMemo(() => computeRemedyStreak(entriesByDate, new Date(), 7), [entriesByDate]);
  const todayIds = entriesByDate[todayKey] || [];
  const pct7Day = Math.min(100, Math.round((streak.last7Days.filter((d) => d.completed).length / 7) * 100));

  const toggleHabit = (habitId: string) => {
    const existing = entriesByDate[todayKey] || [];
    const nextList = existing.includes(habitId)
      ? existing.filter((id) => id !== habitId)
      : [...existing, habitId];
    const next = { ...entriesByDate, [todayKey]: nextList };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event("astrolife:remedy-streak-change"));
    } catch {
      // ignore quota issues
    }
  };

  return (
    <section
      aria-label="7-Day Remedy Habit Tracker"
      style={{
        background: "#FFFFFF",
        border: "1px solid rgba(184, 134, 11, 0.28)",
        borderRadius: "14px",
        padding: "16px 18px",
        marginBottom: "18px",
        boxShadow: "0 2px 12px rgba(184, 134, 11, 0.06)",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
        <div>
          <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.7px", color: "#B8860B" }}>
            7-Day Sadhana Habit Loop · {dashaActive} Dasha
          </div>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "21px", fontWeight: 700, color: "#1A1A1A" }}>
            Daily Remedy Streak Tracker
          </div>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <div style={{ background: "rgba(184,134,11,0.1)", border: "1px solid rgba(184,134,11,0.3)", borderRadius: "10px", padding: "6px 11px", textAlign: "center" }}>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#8A6008" }}>{hydrated ? streak.currentStreak : 0}d</div>
            <div style={{ fontSize: "10px", color: "#6B635B" }}>Current Streak</div>
          </div>
          <div style={{ background: "rgba(21,128,61,0.08)", border: "1px solid rgba(21,128,61,0.25)", borderRadius: "10px", padding: "6px 11px", textAlign: "center" }}>
            <div style={{ fontSize: "16px", fontWeight: 800, color: "#15803D" }}>{hydrated ? pct7Day : 0}%</div>
            <div style={{ fontSize: "10px", color: "#6B635B" }}>7-Day Consistency</div>
          </div>
        </div>
      </div>

      {/* 7-day dots strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "6px", marginBottom: "14px" }}>
        {streak.last7Days.map((day) => {
          const isToday = day.dateKey === todayKey;
          return (
            <div
              key={day.dateKey}
              style={{
                borderRadius: "10px",
                padding: "7px 4px",
                textAlign: "center",
                border: isToday ? "1.5px solid #B8860B" : "1px solid rgba(184,134,11,0.16)",
                background: day.completed ? "rgba(21,128,61,0.10)" : "#FAF7F2",
              }}
            >
              <div style={{ fontSize: "10px", fontWeight: 700, color: isToday ? "#8A6008" : "#6B635B" }}>{day.label}</div>
              <div style={{ fontSize: "14px", marginTop: "2px", color: day.completed ? "#15803D" : "#B8A99A" }}>
                {day.completed ? "✓" : "○"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Today's checklist */}
      <div style={{ display: "grid", gap: "8px" }}>
        {habits.map((h) => {
          const checked = todayIds.includes(h.id);
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => toggleHabit(h.id)}
              style={{
                width: "100%",
                textAlign: "left",
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
                padding: "10px 12px",
                borderRadius: "10px",
                cursor: "pointer",
                background: checked ? "rgba(21,128,61,0.07)" : "#FAF7F2",
                border: checked ? "1px solid rgba(21,128,61,0.35)" : "1px solid rgba(184,134,11,0.18)",
              }}
            >
              <span
                style={{
                  width: "18px",
                  height: "18px",
                  borderRadius: "5px",
                  marginTop: "2px",
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  background: checked ? "#15803D" : "#FFFFFF",
                  color: checked ? "#FFFFFF" : "#6B635B",
                  border: checked ? "1px solid #15803D" : "1px solid rgba(184,134,11,0.35)",
                }}
              >
                {checked ? "✓" : ""}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#1A1A1A" }}>
                  {h.planet} Upay
                </div>
                <div style={{ fontSize: "11.5px", color: "#4A4238", lineHeight: 1.5, marginTop: "2px" }}>
                  {h.action}
                </div>
                <div style={{ fontSize: "10.5px", color: "#8A6008", marginTop: "3px", fontWeight: 600 }}>
                  Best Window: {h.timing}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
