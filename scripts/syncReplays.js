// Builds one small replay file per finished race in app/data/replays.
//   npm run sync:replay              fetches races (and track outlines) not saved yet
//   npm run sync:replay -- --force   rebuilds every race
//   npm run sync:replay -- 21 22     rebuilds just those rounds
// Positions, lap times, pit stops and results come from Jolpi; tyres, race control
// messages and the circuit outline from OpenF1. A race is written only when every request for it succeeds.
const fs = require('fs');
const path = require('path');

const YEAR = '2026';
const ERGAST = 'https://api.jolpi.ca/ergast/f1';
const OPENF1 = 'https://api.openf1.org/v1';
const DATA_DIR = path.join(__dirname, '../app/data/replays');
const INDEX_PATH = path.join(__dirname, '../app/data/replayIndex.js');
const PAGE_SIZE = 100;
// Both APIs are rate limited, so requests are spaced out.
const SPACING = { [ERGAST]: 1200, [OPENF1]: 2200 };

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const lastRequest = {};

async function request(base, query) {
    let status;
    for (let attempt = 1; attempt <= 5; attempt++) {
        await sleep(Math.max(0, (lastRequest[base] || 0) + SPACING[base] - Date.now()));
        lastRequest[base] = Date.now();

        const response = await fetch(`${base}/${query}`, {
            headers: { 'User-Agent': 'f1-replay-sync/1.0', 'Accept': 'application/json' },
        });
        if (response.ok) return response.json();
        status = response.status;
        // OpenF1 answers 404 when a query matches nothing.
        if (base === OPENF1 && status === 404) return [];
        if (status !== 403 && status !== 429 && status < 500) break;
        await sleep(attempt * 3000);
    }
    const hint = base === OPENF1 && status === 401 ? ' (OpenF1 is locked while a session is live, try later)' : '';
    throw new Error(`${query} returned HTTP ${status}${hint}`);
}

const ergast = async (query) => (await request(ERGAST, query)).MRData;
const openf1 = (query) => request(OPENF1, query);

// Follows pagination and hands every page of races to `collect`.
async function ergastPages(endpoint, collect) {
    let offset = 0;
    let total = 0;
    let received = 0;
    do {
        const data = await ergast(`${endpoint}.json?limit=${PAGE_SIZE}&offset=${offset}`);
        total = parseInt(data.total, 10);
        received += collect(data.RaceTable.Races);
        offset += PAGE_SIZE;
    } while (offset < total);
    if (received !== total) throw new Error(`${endpoint}: expected ${total} rows, received ${received}`);
    return total;
}

// "1:42.815" or "27.768" to seconds.
const toSeconds = (text) => {
    if (!text) return null;
    const seconds = text.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
    return Number.isFinite(seconds) ? Math.round(seconds * 1000) / 1000 : null;
};

async function fetchResults() {
    const races = new Map();
    await ergastPages(`${YEAR}/results`, (page) => page.reduce((count, race) => {
        if (races.has(race.round)) races.get(race.round).Results.push(...race.Results);
        else races.set(race.round, race);
        return count + race.Results.length;
    }, 0));
    return [...races.values()].sort((a, b) => a.round - b.round);
}

// laps[lapNumber] = { driverId: { position, time } }
async function fetchLapChart(round) {
    const laps = {};
    const total = await ergastPages(`${YEAR}/${round}/laps`, (page) => {
        let count = 0;
        page.forEach(race => race.Laps.forEach(lap => lap.Timings.forEach(timing => {
            (laps[lap.number] ||= {})[timing.driverId] = {
                position: Number(timing.position),
                time: toSeconds(timing.time),
            };
            count++;
        })));
        return count;
    });
    if (!total) throw new Error('no lap data published yet');
    return laps;
}

async function fetchPitStops(round) {
    const stops = {};
    await ergastPages(`${YEAR}/${round}/pitstops`, (page) => page.reduce((count, race) => {
        race.PitStops.forEach(stop => {
            (stops[stop.driverId] ||= []).push({ lap: Number(stop.lap), duration: toSeconds(stop.duration) });
        });
        return count + race.PitStops.length;
    }, 0));
    return stops;
}

// Turns race control messages into safety car periods, red flags and penalties.
function readRaceControl(messages, totalLaps) {
    const periods = [];
    const redFlags = [];
    const penalties = [];
    let open = null;

    const close = (lap) => {
        if (!open) return;
        periods.push({ ...open, to: Math.max(open.from, lap) });
        open = null;
    };

    [...messages].sort((a, b) => a.date.localeCompare(b.date)).forEach(({ category, flag, message = '', lap_number: lap }) => {
        if (category === 'SafetyCar') {
            const type = /VIRTUAL|VSC/i.test(message) ? 'VSC' : 'SC';
            if (/DEPLOYED/i.test(message)) {
                close(lap);
                open = { type, from: lap };
            } else if (/IN THIS LAP|ENDING/i.test(message)) {
                close(lap);
            }
        } else if (flag === 'RED' || /^RED FLAG\b/i.test(message)) {
            close(lap);
            if (!redFlags.includes(lap)) redFlags.push(lap);
        } else if (/STEWARDS:.*\bPENALTY FOR CAR/i.test(message) && !/SERVED/i.test(message)) {
            penalties.push({ lap, message: message.replace(/^FIA STEWARDS:\s*/i, '').replace(/\s*\(\d\d:\d\d:\d\d\)\s*$/, '') });
        }
    });
    close(totalLaps); // still out at the flag

    return { periods, redFlags, penalties };
}

function buildStints(rows, lapsCompleted, pits) {
    const lastLap = Math.max(lapsCompleted, 1);
    const stints = [];

    [...rows]
        .filter(row => row.lap_start != null)
        .sort((a, b) => a.stint_number - b.stint_number)
        .forEach(row => {
            let from = row.lap_start;
            const previous = stints.at(-1);
            // The feed sometimes starts two stints on one lap. With a stop on that lap the
            // second set ran from the next one; otherwise the first set was never raced.
            if (previous && from <= previous.from) {
                if (pits.some(pit => pit.lap === previous.from)) from = previous.from + 1;
                else stints.pop();
            }
            if (from > lastLap) return;
            if (stints.length) stints.at(-1).to = from - 1;
            stints.push({
                from,
                to: Math.max(from, Math.min(row.lap_end ?? lastLap, lastLap)),
                tyre: ['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET'].includes(row.compound) ? row.compound : 'UNKNOWN',
                age: row.tyre_age_at_start ?? null,
            });
        });

    return stints.length ? stints : null;
}

// Fits coordinates into a 1000 unit box (wider than tall, y pointing down) and
// stamps each point with how far through the lap, in time, the car reached it.
function normaliseTrack(points) {
    const span = (axis) => Math.max(...points.map(p => p[axis])) - Math.min(...points.map(p => p[axis]));
    const turned = span('y') > span('x');
    const shaped = points.map(p => (turned ? { x: p.y, y: p.x, t: p.t } : { x: p.x, y: -p.y, t: p.t }));
    const minX = Math.min(...shaped.map(p => p.x));
    const minY = Math.min(...shaped.map(p => p.y));
    const scale = 1000 / Math.max(...shaped.map(p => p.x - minX), ...shaped.map(p => p.y - minY));
    return shaped.map(p => [
        Math.round((p.x - minX) * scale),
        Math.round((p.y - minY) * scale),
        Math.round(p.t * 10000) / 10000,
    ]);
}

// A usable outline is dense, has no teleporting points and ends where it began.
function isCompleteLap(track) {
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    return track.length >= 100
        && gap(track[0], track.at(-1)) < 60
        && track.every((point, i) => i === 0 || gap(point, track[i - 1]) < 90);
}

// The circuit's shape, traced from the car positions during one quick lap.
async function traceLap(sessionKey, driverNumbers) {
    for (const number of driverNumbers.slice(0, 3)) {
        const laps = await openf1(`laps?session_key=${sessionKey}&driver_number=${number}`);
        const quickest = laps
            .filter(l => l.lap_duration && l.date_start && !l.is_pit_out_lap && l.lap_number > 1)
            .sort((a, b) => a.lap_duration - b.lap_duration)
            .slice(0, 2);

        for (const lap of quickest) {
            const start = Date.parse(lap.date_start);
            const length = lap.lap_duration * 1000;
            const stamp = (ms) => new Date(ms).toISOString().replace('Z', '');
            const samples = await openf1(`location?session_key=${sessionKey}&driver_number=${number}` +
                `&date%3E=${stamp(start)}&date%3C=${stamp(start + length)}`);
            const points = samples
                .filter(p => p.x !== 0 || p.y !== 0)
                .map(p => ({ x: p.x, y: p.y, t: Math.min(1, Math.max(0, (Date.parse(p.date) - start) / length)) }))
                .sort((a, b) => a.t - b.t);
            if (!points.length) continue;
            const track = normaliseTrack(points);
            if (isCompleteLap(track)) return track;
        }
    }
    return null;
}

let previousSessions;

// Returns { track, trackSeason }. Where a race has no clean lap of its own, the previous
// season's race at the same circuit is traced instead. track is null if neither works.
async function fetchTrack(session, drivers) {
    const finishers = [...drivers].sort((a, b) => a.finish - b.finish).map(d => d.number);
    const own = await traceLap(session.session_key, finishers);
    if (own) return { track: own, trackSeason: YEAR };

    const year = String(Number(YEAR) - 1);
    previousSessions ??= await openf1(`sessions?year=${year}&session_name=Race`);
    const earlier = previousSessions.find(s => !s.is_cancelled && s.circuit_key === session.circuit_key);
    if (earlier) {
        const result = await openf1(`session_result?session_key=${earlier.session_key}`);
        const numbers = result.filter(r => r.position).sort((a, b) => a.position - b.position).map(r => r.driver_number);
        const borrowed = await traceLap(earlier.session_key, numbers);
        if (borrowed) return { track: borrowed, trackSeason: year };
    }
    return { track: null, trackSeason: null }; // the page falls back to the position chart
}

// OpenF1 dates are matched on start time, as its session names differ from Jolpi's race names.
const findSession = (sessions, race) => {
    const start = Date.parse(`${race.date}T${race.time || '12:00:00Z'}`);
    return sessions.find(s => !s.is_cancelled && Math.abs(Date.parse(s.date_start) - start) < 36 * 3600 * 1000);
};

async function buildReplay(race, sessions) {
    const session = findSession(sessions, race);
    const stintRows = session ? await openf1(`stints?session_key=${session.session_key}`) : [];
    const messages = session ? await openf1(`race_control?session_key=${session.session_key}`) : [];

    const chart = await fetchLapChart(race.round);
    const pitStops = await fetchPitStops(race.round);
    const totalLaps = Math.max(...Object.keys(chart).map(Number));

    const drivers = race.Results.map(result => {
        const id = result.Driver.driverId;
        const pits = (pitStops[id] || []).sort((a, b) => a.lap - b.lap);
        const positions = [];
        const times = [];
        for (let lap = 1; lap <= totalLaps && chart[lap]?.[id]; lap++) {
            positions.push(chart[lap][id].position);
            times.push(chart[lap][id].time);
        }
        return {
            id,
            number: result.number,
            code: result.Driver.code || result.Driver.familyName.slice(0, 3).toUpperCase(),
            name: `${result.Driver.givenName} ${result.Driver.familyName}`,
            team: result.Constructor.name,
            teamId: result.Constructor.constructorId,
            grid: Number(result.grid), // 0 means a pit lane start
            finish: Number(result.position),
            classified: result.positionText,
            status: result.status,
            positions,
            times,
            stints: buildStints(stintRows.filter(s => String(s.driver_number) === result.number), positions.length, pits),
            pits,
        };
    });

    const { periods, redFlags, penalties } = readRaceControl(messages, totalLaps);
    const circuit = session ? await fetchTrack(session, drivers) : { track: null, trackSeason: null };

    return {
        season: YEAR,
        round: race.round,
        raceName: race.raceName,
        circuitName: race.Circuit.circuitName,
        country: race.Circuit.Location.country,
        date: race.date,
        totalLaps,
        // null tells the page that race control data is missing, not that nothing happened
        safetyCars: messages.length ? periods : null,
        redFlags,
        penalties,
        ...circuit,
        drivers,
    };
}

const filePath = (round) => path.join(DATA_DIR, `${YEAR}-${round}.json`);

function writeIndex() {
    const races = fs.readdirSync(DATA_DIR)
        .filter(file => file.endsWith('.json'))
        .map(file => JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')))
        .sort((a, b) => a.season - b.season || a.round - b.round)
        .map(({ season, round, raceName, date }) => ({ season, round, raceName, date }));
    fs.writeFileSync(INDEX_PATH,
        '// Generated by `npm run sync:replay`. Do not edit by hand.\n' +
        `export const replayIndex = ${JSON.stringify(races, null, 2)};\n`);
}

// Adds outlines to replays saved without one, so they need not be fetched again.
async function addMissingTracks(results, sessions) {
    const failed = [];
    for (const race of results) {
        if (!fs.existsSync(filePath(race.round))) continue;
        const replay = JSON.parse(fs.readFileSync(filePath(race.round), 'utf8'));
        const session = findSession(sessions, race);
        if (replay.track || !session) continue;

        try {
            const numbers = Object.fromEntries(race.Results.map(r => [r.Driver.driverId, r.number]));
            replay.drivers.forEach(driver => { driver.number ??= numbers[driver.id]; });
            Object.assign(replay, await fetchTrack(session, replay.drivers));
            fs.writeFileSync(filePath(race.round), JSON.stringify(replay));
            console.log(`Round ${race.round} ${race.raceName}: track ` +
                (replay.track ? `${replay.track.length} points from ${replay.trackSeason}` : 'unavailable'));
        } catch (error) {
            failed.push(race.round);
            console.error(`Round ${race.round} ${race.raceName} track skipped: ${error.message}`);
        }
    }
    return failed;
}

const needsTrack = (race) => fs.existsSync(filePath(race.round))
    && !JSON.parse(fs.readFileSync(filePath(race.round), 'utf8')).track;

async function sync() {
    const args = process.argv.slice(2);
    const force = args.includes('--force');
    const rounds = args.filter(arg => /^\d+$/.test(arg));
    fs.mkdirSync(DATA_DIR, { recursive: true });

    const results = await fetchResults();
    const races = results.filter(race => {
        if (rounds.length) return rounds.includes(race.round);
        return force || !fs.existsSync(filePath(race.round));
    });
    const patches = results.filter(race => !races.includes(race) && needsTrack(race));
    console.log(`--- F1 ${YEAR} replay sync: ${races.length} race(s) to fetch, ${patches.length} to add a track to ---`);
    if (!races.length && !patches.length) return writeIndex();

    const sessions = await openf1(`sessions?year=${YEAR}&session_name=Race`);
    const failed = [];

    for (const race of races) {
        try {
            const replay = await buildReplay(race, sessions);
            fs.writeFileSync(filePath(race.round), JSON.stringify(replay));
            const starters = replay.drivers.filter(d => d.positions.length);
            const withTyres = starters.filter(d => d.stints).length;
            console.log(`Round ${race.round} ${race.raceName}: ${replay.totalLaps} laps, ` +
                `tyres for ${withTyres}/${starters.length} drivers, track ${replay.track ? 'yes' : 'no'}`);
        } catch (error) {
            failed.push(race.round);
            console.error(`Round ${race.round} ${race.raceName} skipped: ${error.message}`);
        }
    }
    failed.push(...await addMissingTracks(patches, sessions));

    writeIndex();
    if (failed.length) {
        console.error(`Not completed: round(s) ${failed.join(', ')}. Run the command again to retry them.`);
        process.exitCode = 1;
    }
}

sync().catch(error => {
    console.error(`Replay sync failed: ${error.message}`);
    process.exitCode = 1;
});
