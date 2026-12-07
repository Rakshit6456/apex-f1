// Helpers for reading race objects in the Jolpi/Ergast shape.

// Results are not final until a race has had time to run.
const RACE_DURATION_MS = 3 * 60 * 60 * 1000;

// Older seasons have no start time, so assume the very end of race day.
export const getRaceStart = (race) => new Date(`${race.date}T${race.time || '23:59:59Z'}`);

export const hasRaceFinished = (race, now = new Date()) =>
    now - getRaceStart(race) >= RACE_DURATION_MS;

// e.g. "6-8 MAR" or "30 OCT - 1 NOV"
export const formatDateRange = (race) => {
    const parse = (date) => {
        const d = new Date(`${date}T00:00:00Z`);
        return {
            day: d.getUTCDate(),
            month: d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase(),
        };
    };
    const end = parse(race.date);
    if (!race.FirstPractice?.date) return `${end.day} ${end.month}`;

    const start = parse(race.FirstPractice.date);
    return start.month === end.month
        ? `${start.day}-${end.day} ${end.month}`
        : `${start.day} ${start.month} - ${end.day} ${end.month}`;
};

// "Lapped" and "+1 Lap" drivers reached the flag, and a non-starter never retired.
export const isRetirement = (status) => {
    if (!status) return false;
    if (['Finished', 'Lapped', 'Did not start'].includes(status)) return false;
    return !status.startsWith('+');
};

// Shifts a YYYY-MM-DD date by whole days.
export const addDays = (date, days) =>
    new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

// Calendar days from now (UTC) to race day, for races with or without a start time.
export const daysUntil = (race, now = new Date()) =>
    Math.max(0, Math.ceil((Date.parse(`${race.date}T00:00:00Z`) - now) / 86400000));
