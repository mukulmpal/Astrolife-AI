import { calendarDay } from '../src/lib/astro-bank-quality.mjs';

export function marriageFromStatement(row) {
  const date = row.spouseStart?.value?.split('T')[0];
  const sourceCitation = row.spouseStmt?.value;
  if (row.spousePrecision?.value !== '11' || !calendarDay(date) || !sourceCitation ||
      !row.spouseCalendar?.value?.endsWith('/Q1985727')) return null;
  return { type: 'marriage', date, datePrecision: 'day', sourceCitation, label: 'Marriage' };
}

// Preserve existing annotations. Only upgrade an old date when the source confirms it.
export function mergeEvents(existing = [], incoming) {
  const merged = [...existing];
  for (const event of incoming) {
    const i = merged.findIndex(old => old.type === event.type && old.date === event.date &&
      (event.type === 'marriage' || old.label === event.label));
    if (i === -1) merged.push(event);
    else if (event.type === 'marriage' && !merged[i].sourceCitation) {
      merged[i] = { ...merged[i], datePrecision: event.datePrecision, sourceCitation: event.sourceCitation };
    }
  }
  return merged.sort((a, b) => a.date.localeCompare(b.date));
}
