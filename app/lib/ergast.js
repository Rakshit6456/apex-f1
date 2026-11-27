import 'server-only';
import { requestJson, UpstreamError } from './http';
import { CURRENT_SEASON } from './season';

const BASE = process.env.ERGAST_BASE_URL || 'https://api.jolpi.ca/ergast/f1';
const PAGE_SIZE = 100; // the API never returns more rows than this per request

const TEN_MINUTES = 600;
const ONE_WEEK = 604800;

// Finished seasons barely change; the current one updates after every session.
export const cacheTimeFor = (year) => (Number(year) < CURRENT_SEASON ? ONE_WEEK : TEN_MINUTES);

export async function ergast(path, revalidate = TEN_MINUTES) {
    const url = `${BASE}/${path}`;
    const json = await requestJson(url, {
        revalidate,
        // The API's CDN is quicker to reject clients that do not identify themselves.
        headers: { 'User-Agent': 'ApexF1/1.0', 'Accept': 'application/json' },
    });
    if (!json?.MRData) throw new UpstreamError(url, 'unexpected response shape');
    return json.MRData;
}

// Results are paginated by row, so one race can be split across two pages.
export async function ergastAllRaces(path, resultsKey, revalidate) {
    const races = new Map();
    let offset = 0;
    let total = 0;
    let received = 0;

    do {
        const data = await ergast(`${path}?limit=${PAGE_SIZE}&offset=${offset}`, revalidate);
        total = parseInt(data.total, 10) || 0;
        for (const race of data.RaceTable.Races) {
            received += race[resultsKey].length;
            const existing = races.get(race.round);
            if (existing) existing[resultsKey].push(...race[resultsKey]);
            else races.set(race.round, { ...race, [resultsKey]: [...race[resultsKey]] });
        }
        offset += PAGE_SIZE;
    } while (offset < total);

    // Pages cached at different moments can disagree. Refuse a partial season.
    if (received !== total) {
        throw new UpstreamError(`${BASE}/${path}`, `expected ${total} rows, received ${received}`);
    }
    return [...races.values()].sort((a, b) => Number(a.round) - Number(b.round));
}
