import type { Race } from '../types';
import { addDays } from '../utils/race.js';
import { requestJson } from './api';
import { formatLapTime } from './replay.js';

type Lap = { driver_number: number; lap_duration: number | null };
type Driver = { driver_number: number; full_name: string; team_name: string; team_colour: string };
type PracticeSession = { session_key: number; session_name: string; date_start: string };

export type Practice = { name: string; top: { number: string; name: string; team: string; color: string; time: string }[] };

// OpenF1 answers 404 when a query matches nothing, such as a session not yet run.
const openf1 = (path: string) => requestJson(`https://api.openf1.org/v1/${path}`).catch(error => {
  if (error.status === 404) return [];
  throw error;
});

export const hasPractice = (race: { season: string }) => Number(race.season) >= 2023;

// The three fastest drivers of each practice session. Lap files are large, so this is
// only loaded when asked for. OpenF1 refuses free access during live sessions.
export async function getPractice(race: Race): Promise<Practice[]> {
  const firstDay = race.FirstPractice?.date ?? addDays(race.date, -3);
  const sessions: PracticeSession[] = (await openf1(`sessions?year=${race.season}&session_type=Practice`))
    .filter((session: PracticeSession) => {
      const day = session.date_start.slice(0, 10);
      return day >= firstDay && day <= race.date && Date.parse(session.date_start) <= Date.now();
    });

  const results: Practice[] = [];
  // One at a time, because OpenF1 has a tight rate limit.
  for (const session of sessions) {
    const best = new Map<number, number>();
    for (const lap of (await openf1(`laps?session_key=${session.session_key}`)) as Lap[]) {
      if (lap.lap_duration && lap.lap_duration < (best.get(lap.driver_number) ?? Infinity)) best.set(lap.driver_number, lap.lap_duration);
    }
    if (!best.size) continue;
    // Asked for each session, as reserve drivers take over a car in some of them.
    const drivers: Driver[] = await openf1(`drivers?session_key=${session.session_key}`);
    results.push({
      name: session.session_name,
      top: [...best].sort((a, b) => a[1] - b[1]).slice(0, 3).map(([number, duration]) => {
        const driver = drivers.find(d => d.driver_number === number);
        return {
          number: String(number),
          name: driver?.full_name ?? `Driver ${number}`,
          team: driver?.team_name ?? '',
          color: driver?.team_colour ? `#${driver.team_colour}` : '#FFFFFF',
          time: formatLapTime(duration),
        };
      }),
    });
  }
  return results;
}
