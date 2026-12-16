import { useEffect, useState } from "react";
import { listSavedCharts, loadSavedChart, type SavedChartSummary } from "@/lib/user-chart";
import type { ChartData } from "@/lib/astro-engine/calculations";
import { sameBirth, reconcileP6, suggestP6 } from "@/lib/astro-engine/marriage-chart-copies";

function key(id: string) { return "astrolife:p6:v1:" + id; }

export function rememberP6(id: string, gender: string) {
  if (!id) return;
  try { localStorage.setItem(key(id), gender || "unspecified"); } catch { /* Private browsing */ }
}

export async function resolveCopies(chart: ChartData, rows: SavedChartSummary[], id = "") {
  const matches = rows.filter(row => row.id !== id && sameBirth(chart, row));
  const copies = await Promise.all(matches.map(row => loadSavedChart(row.id)));
  const result = reconcileP6(chart, copies.filter((c): c is ChartData => !!c));
  if (result.chart.gender || result.note || !id || chart.gender?.trim()) return result;
  let choice: string | null = null;
  try { choice = localStorage.getItem(key(id)); } catch { /* No storage */ }
  if (choice === "unspecified") return result;
  const manual = choice === "male" || choice === "female";
  const suggested = suggestP6(chart.name);
  const gender = manual ? choice : suggested;
  if (!gender) return result;
  if (!manual && choice !== "suggested:" + gender) {
    rememberP6(id, "suggested:" + gender);
  }
  return { chart: { ...chart, gender }, note: manual ? "P6 saved on this device." : "P6 suggested from first name · auto-selected · confirm or change below." };

}

export function useActiveCopies(active: ChartData, provided?: SavedChartSummary[]) {
  const [state, setState] = useState<{ active: ChartData; provided?: SavedChartSummary[]; result: ReturnType<typeof reconcileP6> }>();
  useEffect(() => {
    let live = true;
    async function load() {
      const rows = provided ?? await listSavedCharts({ includeSavedCopies: true });
      const result = await resolveCopies(active, rows);
      if (live) setState({ active, provided, result });
    }
    void load();
    return () => { live = false; };
  }, [active, provided]);
  return state?.active === active && state.provided === provided ? state.result : undefined;
}
