// Turns API data into the plain values the widgets show. No React Native imports,
// so the tests can run this file in Node.
import { getCountryFlag } from '../utils/flags.js';
import { formatDateRange, getRaceStart, hasRaceFinished } from '../utils/race.js';
import { getTeamColor } from '../utils/teamColors.js';
import type { DriverStanding, Race, Standings } from '../types';

export type NextRaceProps = {
  name: string;
  place: string;
  flag: string;
  dates: string;
  // Large text, such as "73" or "RACE", with its caption, such as "DAYS" or "DAY".
  count: string;
  caption: string;
};

export type StandingsProps = {
  title: string;
  rows: { position: string; code: string; name: string; points: string; color: string }[];
};

const DAY_MS = 86_400_000;
const RACE_MS = 3 * 60 * 60 * 1000;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

// Midnights between now and race day on the user's own calendar.
export function daysToRace(race: Race, now: Date) {
  const [year, month, day] = race.date.split('-').map(Number);
  const raceDay = race.time ? startOfDay(getRaceStart(race)) : new Date(year, month - 1, day);
  return Math.max(0, Math.round((raceDay.getTime() - startOfDay(now).getTime()) / DAY_MS));
}

export function nextRaceProps(races: Race[], now: Date): NextRaceProps {
  const race = races.find(r => !hasRaceFinished(r, now));
  if (!race) return { name: 'Season complete', place: '', flag: '🏁', dates: '', count: '—', caption: '' };

  const days = daysToRace(race, now);
  return {
    name: race.raceName.replace('Grand Prix', 'GP'),
    place: race.Circuit.Location.locality,
    flag: getCountryFlag(race.Circuit.Location.country),
    dates: formatDateRange(race),
    count: days === 0 ? 'RACE' : String(days),
    caption: days === 0 ? 'DAY' : days === 1 ? 'DAY TO GO' : 'DAYS TO GO',
  };
}

// iOS shows each entry at its time without waking the app: one per midnight, plus
// one at the end of each race so the next one takes over.
export function nextRaceTimeline(races: Race[], now: Date, days = 14) {
  const midnights = Array.from(
    { length: days },
    (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i + 1),
  );
  const last = midnights[midnights.length - 1];
  const raceEnds = races
    .map(race => new Date(getRaceStart(race).getTime() + RACE_MS))
    .filter(end => end > now && end < last);

  return [now, ...midnights, ...raceEnds]
    .sort((a, b) => a.getTime() - b.getTime())
    .map(date => ({ date, props: nextRaceProps(races, date) }));
}

export function standingsProps(standings: Standings<DriverStanding>, season: number): StandingsProps {
  return {
    title: standings.round ? `${season} · ROUND ${standings.round}` : String(season),
    rows: standings.entries.slice(0, 5).map(({ position, points, Driver, Constructors }, index) => ({
      position: position ?? String(index + 1),
      code: Driver.code ?? Driver.familyName.slice(0, 3).toUpperCase(),
      name: Driver.familyName,
      points,
      color: getTeamColor(Constructors.at(-1)?.name),
    })),
  };
}
