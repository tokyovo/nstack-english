// Calendar days are `YYYY-MM-DD` strings in the learner's local time (see `localDay`); the
// arithmetic below runs on UTC midnights of those strings, so no time zone or DST shift enters it.
const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(day: string, count: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The fair streak: practised days counted walking back from today. Today without an answer yet is
 * neither counted nor a gap; a single missed day is skipped (not counted); two missed in a row end it.
 */
export function streak(days: readonly string[], today: string): number {
  const practised = new Set(days);
  const earliest = days.reduce((min, day) => (day < min ? day : min), today);
  let count = practised.has(today) ? 1 : 0;
  let missed = 0;
  for (let day = addDays(today, -1); day >= earliest && missed < 2; day = addDays(day, -1)) {
    if (practised.has(day)) {
      count += 1;
      missed = 0;
    } else {
      missed += 1;
    }
  }
  return count;
}

/** The seven days, Monday to Sunday, of the week that holds `today`. */
export function weekOf(today: string): string[] {
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const monday = addDays(today, -((weekday + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
