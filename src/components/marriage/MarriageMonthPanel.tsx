import type { rankMarriageMonths } from "@/lib/astro-engine/marriage-months";

type Outlook = ReturnType<typeof rankMarriageMonths>;

export function MarriageMonthPanel({ outlook, couple, missingP6 }: { outlook: Outlook; couple: boolean; missingP6: boolean }) {
  const { all, ranked } = outlook;
  const first = ranked[0];
  const next = ranked.slice(1, 3);
  const center = all.findIndex(m => m.key === first?.key);
  let left = center, right = center;
  const nearby = (n: number) => ranked.slice(0,3).some(m => m.key === all[n].key);
  while (left > 0 && nearby(left - 1)) left--;
  while (right >= 0 && right + 1 < all.length && nearby(right + 1)) right++;
  return (
    <section className="card" style={{ color:"#4A4238", lineHeight:1.6, fontSize:13 }}>
      <div className="card-tag">{couple ? "COUPLE OVERLAP" : "INDIVIDUAL OUTLOOK"} · EXPLORATORY</div>
      <h3 className="card-title serif">{first?.month ?? "No qualifying full month"}</h3>
      {first && <>
        <p>{first.direct} of {first.n} days met at least six rules {couple ? "for both charts" : ""} without extending transit signs.</p>
        {next.length > 0 && <p>Other leading months · {next.map(m=>m.month).join(" · ")}</p>}
        {right > left && <p>Consecutive leading months · {all[left].month} – {all[right].month}</p>}
      </>}
      <p style={{ marginBlock:12 }}>The index averages daily grades from occupied signs. A complete month needs at least one 6/8 day {couple ? "for both partners on the same date" : ""} to qualify. Expanded contacts are shown separately. This experimental index is not a probability.</p>
      {missingP6 && <p>P6 is unspecified for a chart. Missing rules add no points. Set P6 above to include it.</p>}
      {couple && <p>Each day gives more weight to the lower partner grade. The 6/8 count requires both charts to qualify on matching calendar dates at their own UTC offsets.</p>}
      <details>
        <summary>How daily grades work</summary>
        <p>0–2 rules → 0 · 3 → 15 · 4 → 40 · 5 → 70 · 6 → 90 · 7–8 → 100.</p>
        {couple && <p>When both meet four rules, the lower grade carries 80% and the higher 20%. Otherwise the split is 90% and 10%, capped at 25.</p>}
      </details>
      {all.map(m => (
        <details key={m.key} style={{ borderTop:"1px solid #e7dfd0", paddingBlock:10 }}>
          <summary style={{ cursor:"pointer", fontWeight:600 }}>
            <span style={{ float:"right" }}>{m.eligible ? (m.direct ? m.index.toFixed(1) + "/100" : "Unranked") : "Partial"}</span>
            {m.month}{m.key === first?.key ? " ★" : ""}
            <div style={{ height:5, background:"#f2ece0", borderRadius:5, marginTop:6 }}>
              <div style={{ height:"100%", width:m.index+"%", background:m.key===first?.key?"#97701c":"#cbb78c", borderRadius:5 }} />
            </div>
          </summary>
          <div style={{ paddingTop:8 }}>
            <div>Coverage · {m.n}/{m.total} days</div>
            <div>6/8 days · {m.direct} without sign expansion · {m.strong} including retrograde and sandhi expansion</div>
            <div>Retrograde observed · {m.retro} days</div>
            <div>Mean nearest Jupiter contact · {m.gap === null ? "Unavailable" : m.gap.toFixed(2)+"°"} (tie-break only)</div>
            <div>Most frequent {couple ? "shared " : ""}rules including expansion · {m.reasons.map(([id,n])=>id+" ("+n+"d)").join(" · ") || "None"}</div>
          </div>
        </details>
      ))}
    </section>
  );
}
