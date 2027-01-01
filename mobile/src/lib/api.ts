import AsyncStorage from '@react-native-async-storage/async-storage';
import { calendar2027 as announced } from '../data/calendar2027.js';
import results2026 from '../data/results2026.json';
import { schedule2026 } from '../data/schedule2026.js';
import { standings2026 } from '../data/standings2026.js';
import type {
  Article, ConstructorStanding, DriverStanding, Loaded, Race, RaceResults, SeasonResults, Standings,
} from '../types';
import { FEEDS, newestFirst, parseFeed } from './newsFeed.js';
import { mergePages, slimRace } from './results.js';
import { CURRENT_SEASON, NEXT_SEASON } from './season.js';

// The plain JS file gives TypeScript no useful types.
const calendar2027 = announced as Race[];

const BASE = 'https://api.jolpi.ca/ergast/f1';
const TIMEOUT_MS = 8000;
const FRESH_MS = 10 * 60 * 1000;
const PAGE_SIZE = 100; // the API never returns more rows than this per request
const REQUEST_GAP_MS = 260; // the API allows four requests a second

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// The time limit covers the body too, as reading it can also stall.
async function request<T>(url: string, read: (res: Response) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
    return await read(res);
  } finally {
    clearTimeout(timer);
  }
}

export const requestJson = (url: string) => request(url, res => res.json());

let nextSlot = 0;

async function ergast(path: string, retry = true) {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + REQUEST_GAP_MS;
  if (slot > now) await wait(slot - now);

  try {
    const json = await requestJson(`${BASE}/${path}`);
    if (!json?.MRData) throw new Error('unexpected response shape');
    return json.MRData;
  } catch (error) {
    if (!retry || (error as { status?: number }).status !== 429) throw error;
    await wait(1500);
    return ergast(path, false);
  }
}

async function ergastAllRaces(path: string, key: 'Results' | 'SprintResults') {
  const pages = [await ergast(`${path}?limit=${PAGE_SIZE}`)];
  for (let offset = PAGE_SIZE; offset < Number(pages[0].total); offset += PAGE_SIZE) {
    pages.push(await ergast(`${path}?limit=${PAGE_SIZE}&offset=${offset}`));
  }
  return mergePages(pages, key).map(race => slimRace(race, key));
}

const nonEmpty = <T,>(list: T[] | undefined): T[] => {
  if (!list?.length) throw new Error('API returned no data');
  return list;
};

type Saved<T> = { savedAt: number; data: T };

async function readSaved<T>(key: string): Promise<Saved<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Recent responses are reused; otherwise the API, then the last response, then the
// bundled copy. This never throws, so every screen works offline. Pass null where
// nothing is bundled.
async function load<T, B extends T | null = T>(
  key: string, live: () => Promise<T>, bundled: B, force = false, freshFor = FRESH_MS,
): Promise<Loaded<T | B>> {
  const saved = await readSaved<T>(key);
  if (saved && !force && Date.now() - saved.savedAt < freshFor) return { data: saved.data, source: 'live' };

  try {
    const data = await live();
    // A full disk must not hide data that has just been fetched.
    AsyncStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data })).catch(() => {});
    return { data, source: 'live' };
  } catch (error) {
    console.warn(`[api] ${key}: ${error instanceof Error ? error.message : error}`);
    if (saved) return { data: saved.data, source: 'cached' };
    return { data: bundled, source: bundled === null ? 'unavailable' : 'bundled' };
  }
}

// Finished seasons barely change.
const freshFor = (year: number) => (year < CURRENT_SEASON ? 30 * 86_400_000 : FRESH_MS);
const isCurrent = (year: number) => year === CURRENT_SEASON;

const loadSchedule = <B extends Race[] | null>(year: number, bundled: B, force?: boolean) =>
  load<Race[], B>(
    `schedule:${year}`,
    async () => nonEmpty<Race>((await ergast(`${year}.json?limit=100`)).RaceTable.Races),
    bundled,
    force,
    freshFor(year),
  );

export const getSchedule = (force?: boolean) => loadSchedule<Race[]>(CURRENT_SEASON, schedule2026, force);

export const getSeasonSchedule = (year: number, force?: boolean) =>
  loadSchedule<Race[] | null>(year, isCurrent(year) ? schedule2026 : null, force);

// Until the API publishes next season, its announced dates are used. An empty
// answer is expected then, so it is not treated as a failure.
export const getNextSchedule = (force?: boolean) =>
  load<Race[]>(
    `schedule:${NEXT_SEASON}`,
    async () => {
      const races: Race[] = (await ergast(`${NEXT_SEASON}.json?limit=100`)).RaceTable.Races;
      return races.length ? races : calendar2027;
    },
    calendar2027,
    force,
  );

const loadDrivers = <B extends Standings<DriverStanding> | null>(year: number, bundled: B, force?: boolean) =>
  load<Standings<DriverStanding>, B>(
    `drivers:${year}`,
    async () => {
      const list = (await ergast(`${year}/driverStandings.json?limit=100`)).StandingsTable.StandingsLists[0];
      return { round: list?.round ?? null, entries: nonEmpty<DriverStanding>(list?.DriverStandings) };
    },
    bundled,
    force,
    freshFor(year),
  );

const loadConstructors = <B extends Standings<ConstructorStanding> | null>(year: number, bundled: B, force?: boolean) =>
  load<Standings<ConstructorStanding>, B>(
    `constructors:${year}`,
    async () => {
      const list = (await ergast(`${year}/constructorStandings.json?limit=100`)).StandingsTable.StandingsLists[0];
      return { round: list?.round ?? null, entries: nonEmpty<ConstructorStanding>(list?.ConstructorStandings) };
    },
    bundled,
    force,
    freshFor(year),
  );

const bundledDrivers: Standings<DriverStanding> = { round: standings2026.round, entries: standings2026.drivers };
const bundledConstructors: Standings<ConstructorStanding> = { round: standings2026.round, entries: standings2026.constructors };
const bundledResults: SeasonResults = results2026;

export const getDriverStandings = (force?: boolean) =>
  loadDrivers<Standings<DriverStanding>>(CURRENT_SEASON, bundledDrivers, force);
export const getConstructorStandings = (force?: boolean) =>
  loadConstructors<Standings<ConstructorStanding>>(CURRENT_SEASON, bundledConstructors, force);

export const getSeasonDrivers = (year: number, force?: boolean) =>
  loadDrivers<Standings<DriverStanding> | null>(year, isCurrent(year) ? bundledDrivers : null, force);
export const getSeasonConstructors = (year: number, force?: boolean) =>
  loadConstructors<Standings<ConstructorStanding> | null>(year, isCurrent(year) ? bundledConstructors : null, force);

// One race. data is null if it has no published results.
export const getRaceResults = (year: number, round: string, force?: boolean) =>
  load<RaceResults | null>(
    `results:${year}:${round}`,
    async () => {
      const race = (await ergast(`${year}/${round}/results.json?limit=100`)).RaceTable.Races[0];
      return race ? slimRace(race, 'Results') as RaceResults : null;
    },
    isCurrent(year) ? bundledResults.races.find(race => race.round === round) ?? null : null,
    force,
    freshFor(year),
  );

// Every Grand Prix and sprint of a season. This takes about eight requests, so the
// current season is reused for an hour.
export const getSeasonResults = (year: number, force?: boolean) =>
  load<SeasonResults, SeasonResults | null>(
    `season:${year}`,
    async () => {
      const races = nonEmpty(await ergastAllRaces(`${year}/results.json`, 'Results')) as RaceResults[];
      const sprints = await ergastAllRaces(`${year}/sprint.json`, 'SprintResults');
      return { races, sprints } as SeasonResults;
    },
    isCurrent(year) ? bundledResults : null,
    force,
    Math.max(freshFor(year), 60 * 60 * 1000),
  );

// A driver's qualifying position by round.
export const getQualifying = (year: number, driverId: string, force?: boolean) =>
  load<Record<string, number>, null>(
    `qualifying:${year}:${driverId}`,
    async () => {
      const races = (await ergast(`${year}/drivers/${driverId}/qualifying.json?limit=100`)).RaceTable.Races;
      return Object.fromEntries(races.map((race: { round: string; QualifyingResults: { position: string }[] }) =>
        [race.round, Number(race.QualifyingResults[0].position)]));
    },
    null,
    force,
    freshFor(year),
  );

// Every news source that answers, newest first. One failing does not affect the rest.
export const getNews = (force?: boolean) =>
  load<Article[], null>(
    'news',
    async () => {
      const feeds = await Promise.allSettled(
        FEEDS.map(async feed => parseFeed(await request(feed.url, res => res.text()), feed) as Article[]));
      return nonEmpty(feeds.flatMap(feed => (feed.status === 'fulfilled' ? feed.value : [])).sort(newestFirst));
    },
    null,
    force,
  );
