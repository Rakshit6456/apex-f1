import 'server-only';
import { cache } from 'react';
import { ergast, ergastAllRaces, cacheTimeFor } from './ergast';
import { CURRENT_SEASON, NEXT_SEASON } from './season';
import { schedule2026 } from '../data/schedule2026';
import { results2026 } from '../data/results2026';
import { sprints2026 } from '../data/sprints2026';
import { standings2026 } from '../data/standings2026';
import { calendar2027 } from '../data/calendar2027';
import { hasRaceFinished } from '../utils/race';

// Every loader resolves to { data, source }, so pages can say what they are showing:
//   'live'        fresh (or cached) from the API
//   'snapshot'    the saved copy in app/data, because the API failed
//   'unavailable' the API failed and there is no saved copy
const isSnapshotSeason = (year) => Number(year) === CURRENT_SEASON;

async function load(label, live, snapshot, empty) {
    try {
        return { data: await live(), source: 'live' };
    } catch (error) {
        console.error(`[data] ${label}: ${error.message}`);
        if (snapshot) return { data: snapshot(), source: 'snapshot' };
        return { data: empty, source: 'unavailable' };
    }
}

const nonEmpty = (list) => {
    if (!list?.length) throw new Error('API returned no data');
    return list;
};

export const getSchedule = cache((year) => load(
    `${year} schedule`,
    async () => nonEmpty((await ergast(`${year}.json?limit=100`, cacheTimeFor(year))).RaceTable.Races),
    isSnapshotSeason(year) && (() => schedule2026),
    [],
));

// Next season's calendar: the API's once it has one, until then the announced dates.
// data is empty if there is neither.
export const getNextSchedule = cache(async () => {
    try {
        const races = (await ergast(`${NEXT_SEASON}.json?limit=100`, 3600)).RaceTable.Races;
        if (races.length) return { data: races };
    } catch (error) {
        console.error(`[data] ${NEXT_SEASON} schedule: ${error.message}`);
    }
    return { data: calendar2027.filter(race => race.season === String(NEXT_SEASON)) };
});

const STANDINGS = {
    drivers: {
        path: 'driverStandings',
        key: 'DriverStandings',
        getId: (item) => item.Driver.driverId,
    },
    constructors: {
        path: 'constructorStandings',
        key: 'ConstructorStandings',
        getId: (item) => item.Constructor.constructorId,
    },
};

// data: { round, entries }
export const getStandings = cache((year, kind) => {
    const { path, key } = STANDINGS[kind];
    return load(
        `${year} ${kind} standings`,
        async () => {
            const data = await ergast(`${year}/${path}.json?limit=100`, cacheTimeFor(year));
            const list = data.StandingsTable.StandingsLists[0];
            return { round: list?.round, entries: nonEmpty(list?.[key]) };
        },
        isSnapshotSeason(year) && (() => ({ round: standings2026.round, entries: standings2026[kind] })),
        { round: null, entries: [] },
    );
});

// Asking for P1, P2 and P3 separately keeps each response under the 100 row limit.
async function getPodiumCounts(year, getId) {
    const pages = await Promise.all(
        [1, 2, 3].map(position => ergast(`${year}/results/${position}.json?limit=100`, cacheTimeFor(year)))
    );
    const counts = {};
    pages.forEach(page => page.RaceTable.Races.forEach(race => race.Results.forEach(result => {
        const id = getId(result);
        counts[id] = (counts[id] || 0) + 1;
    })));
    return counts;
}

export async function getStandingsWithPodiums(year, kind) {
    const standings = await getStandings(year, kind);
    // The saved copy already carries podiums.
    if (standings.source !== 'live') return standings;

    const { getId } = STANDINGS[kind];
    // If only this lookup fails, show podiums as unknown rather than zero.
    const podiums = await getPodiumCounts(year, getId).catch(error => {
        console.error(`[data] ${year} podiums: ${error.message}`);
        return null;
    });
    return {
        ...standings,
        data: {
            ...standings.data,
            entries: standings.data.entries.map(item => ({
                ...item,
                podiums: podiums ? String(podiums[getId(item)] || 0) : null,
            })),
        },
    };
}

// data: the race with its Results, or null if it has not been run yet.
export const getRaceResults = cache((year, round) => load(
    `${year} round ${round} results`,
    async () => {
        const data = await ergast(`${year}/${round}/results.json?limit=100`, cacheTimeFor(year));
        return data.RaceTable.Races[0] || null;
    },
    isSnapshotSeason(year) && results2026[round] && (() => results2026[round]),
    null,
));

// Every Grand Prix and sprint result of a season. data: { races, sprints }
export const getSeasonResults = cache((year) => load(
    `${year} season results`,
    async () => {
        const revalidate = cacheTimeFor(year);
        const races = nonEmpty(await ergastAllRaces(`${year}/results.json`, 'Results', revalidate));
        const sprints = await ergastAllRaces(`${year}/sprint.json`, 'SprintResults', revalidate);
        return { races, sprints };
    },
    isSnapshotSeason(year) && (() => ({
        races: Object.values(results2026),
        sprints: Object.values(sprints2026),
    })),
    { races: [], sprints: [] },
));

// The latest three races that have published results.
export async function getRecentRaces() {
    const schedule = await getSchedule(CURRENT_SEASON);
    const finished = schedule.data.filter(race => hasRaceFinished(race)).reverse();
    const recent = [];
    let usedSnapshot = schedule.source !== 'live';

    // Look one race further back in case the newest results are not published yet.
    for (const race of finished.slice(0, 4)) {
        const result = await getRaceResults(CURRENT_SEASON, race.round);
        if (result.source === 'snapshot') usedSnapshot = true;
        if (result.data?.Results?.length) recent.push(result.data);
        if (recent.length === 3) break;
    }

    if (recent.length === 0 && finished.length > 0) return { data: [], source: 'unavailable' };
    return { data: recent, source: usedSnapshot ? 'snapshot' : 'live' };
}

export const getDrivers = cache((year) => load(
    `${year} drivers`,
    // Without a limit the API returns only the first 30 drivers.
    async () => nonEmpty((await ergast(`${year}/drivers.json?limit=100`, cacheTimeFor(year))).DriverTable.Drivers),
    isSnapshotSeason(year) && (() => standings2026.drivers.map(s => s.Driver)),
    [],
));

export const getDriverStats = cache((year, driverId) => load(
    `${year} stats for ${driverId}`,
    async () => {
        const base = `${year}/drivers/${driverId}`;
        const revalidate = cacheTimeFor(year);
        const [standingsData, resultsData, qualifyingData] = await Promise.all([
            ergast(`${base}/driverStandings.json`, revalidate),
            ergast(`${base}/results.json?limit=100`, revalidate),
            ergast(`${base}/qualifying.json?limit=100`, revalidate),
        ]);

        const standing = standingsData.StandingsTable.StandingsLists[0]?.DriverStandings[0];
        const races = resultsData.RaceTable.Races;
        const count = (list, test) => String(list.filter(test).length);

        return {
            points: standing?.points || '0',
            wins: standing?.wins || '0',
            position: standing?.position || 'N/A',
            podiums: count(races, r => parseInt(r.Results[0].position, 10) <= 3),
            poles: count(qualifyingData.RaceTable.Races, q => q.QualifyingResults[0].position === '1'),
            fastestLaps: count(races, r => r.Results[0].FastestLap?.rank === '1'),
            qualifying: Object.fromEntries(qualifyingData.RaceTable.Races.map(
                q => [Number(q.round), Number(q.QualifyingResults[0].position)])),
            team: standing?.Constructors[0]?.name || races.at(-1)?.Results[0].Constructor.name || 'N/A',
            number: standing?.Driver.permanentNumber || races.at(-1)?.Results[0].number || 'N/A',
        };
    },
    null,
    null,
));

// data: summary of a circuit's history, or { noHistory: true }
export const getCircuitInsights = cache((circuitId) => load(
    `circuit ${circuitId}`,
    async () => {
        // One call: every race winner ever recorded at this circuit.
        const data = await ergast(`circuits/${circuitId}/results/1.json?limit=100`, 86400);
        const races = data.RaceTable.Races;
        if (races.length === 0) return { noHistory: true };

        const wins = {};
        races.forEach(race => {
            const constructor = race.Results[0]?.Constructor;
            if (!constructor) return;
            wins[constructor.constructorId] ??= { name: constructor.name, wins: 0 };
            wins[constructor.constructorId].wins += 1;
        });
        const previous = races.find(r => r.season === String(CURRENT_SEASON - 1));

        return {
            noHistory: false,
            firstHeld: String(Math.min(...races.map(r => Number(r.season)))),
            totalRacesRecorded: races.length,
            lastYearWinner: previous ? {
                name: `${previous.Results[0].Driver.givenName} ${previous.Results[0].Driver.familyName}`,
                team: previous.Results[0].Constructor.name,
            } : null,
            mostSuccessfulConstructor: Object.values(wins).sort((a, b) => b.wins - a.wins)[0] || null,
        };
    },
    null,
    null,
));
