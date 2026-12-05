export interface StreakDayEntry {
  dateKey: string; // YYYY-MM-DD (local date)
  completedIds: string[];
}

export interface RemedyStreakState {
  currentStreak: number;
  longestStreak: number;
  todayCompletedCount: number;
  targetDays: number;
  last7Days: Array<{
    dateKey: string;
    label: string;
    completed: boolean;
    count: number;
  }>;
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysLocal(date: Date, deltaDays: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + deltaDays);
  return next;
}

export function computeRemedyStreak(
  entriesByDate: Record<string, string[]>,
  today: Date = new Date(),
  targetDays = 7
): RemedyStreakState {
  const todayKey = toLocalDateKey(today);
  const last7Days: RemedyStreakState["last7Days"] = [];

  for (let offset = -(targetDays - 1); offset <= 0; offset += 1) {
    const dt = addDaysLocal(today, offset);
    const key = toLocalDateKey(dt);
    const list = Array.isArray(entriesByDate[key]) ? entriesByDate[key] : [];
    last7Days.push({
      dateKey: key,
      label: WEEKDAY_SHORT[dt.getDay()],
      completed: list.length > 0,
      count: list.length,
    });
  }

  // Current consecutive streak up to today (or yesterday if today not logged yet)
  let currentStreak = 0;
  const hasToday = (entriesByDate[todayKey]?.length ?? 0) > 0;
  let cursor = hasToday ? 0 : -1;
  while (cursor > -365) {
    const k = toLocalDateKey(addDaysLocal(today, cursor));
    if ((entriesByDate[k]?.length ?? 0) > 0) {
      currentStreak += 1;
      cursor -= 1;
    } else {
      break;
    }
  }

  // Longest streak across recorded sorted keys
  const activeDates = Object.keys(entriesByDate)
    .filter((k) => (entriesByDate[k]?.length ?? 0) > 0)
    .sort();

  let longestStreak = 0;
  let run = 0;
  let prevTime: number | null = null;

  for (const key of activeDates) {
    const [yy, mm, dd] = key.split("-").map(Number);
    if (!yy || !mm || !dd) continue;
    const utcMid = Date.UTC(yy, mm - 1, dd);
    if (prevTime !== null && utcMid - prevTime === 86_400_000) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevTime = utcMid;
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    todayCompletedCount: entriesByDate[todayKey]?.length ?? 0,
    targetDays,
    last7Days,
  };
}
