import { schedule2026 } from '../data/schedule2026';
import { hasRaceFinished, isRetirement } from './race';

const ERGAST_BASE = 'https://api.jolpi.ca/ergast/f1';

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Returns the MRData payload, retrying a couple of times before giving up.
// A browser reports a rate limited reply as a plain network error (the response
// carries no CORS header), so thrown errors are retried as well as HTTP 429.
// Note the API never returns more than 100 rows per request.
const fetchErgast = async (path, revalidate = 86400) => {
    for (let attempt = 1; ; attempt++) {
        const lastTry = attempt === 3;
        let res;
        try {
            res = await fetch(`${ERGAST_BASE}/${path}`, { next: { revalidate } });
        } catch (error) {
            if (lastTry) throw error;
        }
        if (res?.ok) return (await res.json()).MRData;
        if (res && (res.status !== 429 || lastTry)) throw new Error(`${path} returned HTTP ${res.status}`);
        await sleep(attempt * 1000);
    }
};

// ── Offline snapshot (used when Jolpi is down), refreshed by `npm run sync:f1` ──
// The larger files are imported on demand so they only download when needed.

const loadLocalResults = async () => (await import('../data/results2026')).results2026;

const loadLocalStandings = async (key) => {
    const { standings2026 } = await import('../data/standings2026');
    return standings2026[key].map(s => ({ ...s, snapshotRound: standings2026.round }));
};

// ── API functions ─────────────────────────────────────────────────────────────

export const getNextRace = async () => {
    try {
        const data = await fetchErgast('current/next.json', 3600);
        return data.RaceTable.Races[0];
    } catch {
        return schedule2026.find(r => !hasRaceFinished(r)) || null;
    }
};

const getTopStandings = async (type, listKey, localKey) => {
    try {
        const data = await fetchErgast(`current/${type}.json`);
        const standings = data.StandingsTable.StandingsLists[0]?.[listKey];
        if (!standings?.length) throw new Error('empty');
        return standings.slice(0, 3);
    } catch {
        return (await loadLocalStandings(localKey)).slice(0, 3);
    }
};

export const getDriverStandings = () =>
    getTopStandings('driverStandings', 'DriverStandings', 'drivers');

export const getConstructorStandings = () =>
    getTopStandings('constructorStandings', 'ConstructorStandings', 'constructors');

// Asking for P1, P2 and P3 separately keeps each response under the 100 row limit.
const getPodiumCounts = async (year, getId) => {
    const pages = await Promise.all(
        [1, 2, 3].map(position => fetchErgast(`${year}/results/${position}.json?limit=100`))
    );
    const counts = {};
    pages.forEach(data => {
        data.RaceTable.Races.forEach(race => {
            race.Results.forEach(r => {
                const id = getId(r);
                counts[id] = (counts[id] || 0) + 1;
            });
        });
    });
    return counts;
};

const getFullStandings = async (year, { type, listKey, localKey, getId }) => {
    try {
        const data = await fetchErgast(`${year}/${type}.json?limit=100`);
        const standings = data.StandingsTable.StandingsLists[0]?.[listKey];
        if (!standings?.length) throw new Error('empty');

        // If only the podium lookup fails, show it as unknown rather than zero.
        const podiums = await getPodiumCounts(year, getId).catch(error => {
            console.error(`Error counting podiums for ${year}:`, error);
            return null;
        });
        return standings.map(s => ({
            ...s,
            podiums: podiums ? String(podiums[getId(s)] || 0) : null,
        }));
    } catch (error) {
        if (parseInt(year) === 2026) return loadLocalStandings(localKey);
        console.error(`Error fetching ${type} for ${year}:`, error);
        return [];
    }
};

export const getFullDriverStandings = (year) => getFullStandings(year, {
    type: 'driverStandings',
    listKey: 'DriverStandings',
    localKey: 'drivers',
    getId: (item) => item.Driver.driverId,
});

export const getFullConstructorStandings = (year) => getFullStandings(year, {
    type: 'constructorStandings',
    listKey: 'ConstructorStandings',
    localKey: 'constructors',
    getId: (item) => item.Constructor.constructorId,
});

const getSafetyCarCount = (raceControlMessages = []) => {
    return raceControlMessages.filter(m => {
        if (m.category !== "SafetyCar") return false;
        if (!m.message) return false;
        return /DEPLOYED/i.test(m.message);
    }).length;
};

const summarizeRace = (race, results, safetyCars = null) => {
    const driverName = (r) => `${r.Driver?.givenName || ''} ${r.Driver?.familyName || ''}`.trim();
    const fastest = results.find(r => r.FastestLap?.rank === "1");

    return {
        round: race.round,
        raceName: race.raceName,
        circuitName: race.Circuit?.circuitName,
        locality: race.Circuit?.Location?.locality,
        country: race.Circuit?.Location?.country,
        date: race.date,
        top3: results.slice(0, 3).map(r => ({
            position: r.position,
            name: driverName(r),
            team: r.Constructor?.name || r.Constructors?.[0]?.name || '',
            time: r.Time?.time || r.status || '',
        })),
        fastestLap: fastest ? { driver: driverName(fastest), time: fastest.FastestLap?.Time?.time || '' } : null,
        totalLaps: results[0]?.laps || '',
        safetyCars,
        retirements: results.filter(r => isRetirement(r.status)).length,
    };
};

// OpenF1 is an optional extra: it blocks free access while a session is live,
// so a failure here must never take the race results down with it.
const fetchOpenF1 = async (path) => {
    try {
        const res = await fetch(`https://api.openf1.org/v1/${path}`, { next: { revalidate: 86400 } });
        return res.ok ? await res.json() : null;
    } catch {
        return null;
    }
};

const getLocalRecentRaces = async () => {
    const results = await loadLocalResults();
    return schedule2026
        .filter(race => results[race.round])
        .slice(-3)
        .reverse()
        .map(race => summarizeRace(race, results[race.round].Results));
};

export const getRecentRacesCurrent = async () => {
    try {
        const schedule = await fetchErgast('current.json?limit=100');
        const completed = schedule.RaceTable.Races.filter(race => hasRaceFinished(race));
        if (completed.length === 0) return [];

        const latest = completed.reverse();
        const sessions = await fetchOpenF1(`sessions?year=${latest[0].season}&session_name=Race`) || [];

        // One race at a time keeps within the API's rate limit. A race whose results
        // are not published yet is skipped in favour of the one before it.
        const summaries = [];
        for (const race of latest.slice(0, 4)) {
            const data = await fetchErgast(`current/${race.round}/results.json`);
            const results = data.RaceTable.Races[0]?.Results || [];
            if (results.length === 0) continue;

            const session = sessions.find(s => s.date_start?.startsWith(race.date));
            const messages = session ? await fetchOpenF1(`race_control?session_key=${session.session_key}`) : null;
            summaries.push(summarizeRace(race, results, messages ? getSafetyCarCount(messages) : null));
            if (summaries.length === 3) break;
        }

        if (summaries.length === 0) throw new Error('empty');
        return summaries;
    } catch {
        return getLocalRecentRaces();
    }
};

export const getFullScheduleCurrent = async () => {
    try {
        const data = await fetchErgast('current.json?limit=100');
        return data.RaceTable.Races || [];
    } catch (error) {
        console.error("Error fetching full schedule:", error);
        return [];
    }
};

export const getSeasonSchedule = async (year) => {
    try {
        const data = await fetchErgast(`${year}.json?limit=100`);
        const races = data.RaceTable.Races || [];
        if (races.length) return races;
        throw new Error('empty');
    } catch {
        return parseInt(year) === 2026 ? schedule2026 : [];
    }
};

export const getRaceResults = async (year, round) => {
    try {
        const res = await fetch(`https://api.jolpi.ca/ergast/f1/${year}/${round}/results.json`, { next: { revalidate: 3600 } });
        if (res.ok) {
            const data = await res.json();
            const race = data.MRData.RaceTable.Races[0];
            
            if (race && race.Results) {
                // IMPORTANT: Transform data to ensure Constructors is an array (which the UI expects)
                race.Results = race.Results.map(r => ({
                    ...r,
                    Constructors: r.Constructor ? [r.Constructor] : (r.Constructors || [])
                }));
                return race;
            }
        }
    } catch (error) {
        console.error(`Error fetching results for ${year} round ${round}:`, error);
    }

    // Fallback to local data for 2026 if API fails or has no data
    if (parseInt(year) === 2026) {
        const results = await loadLocalResults();
        return results[String(round)] || null;
    }

    return null;
};

export const getDriversForSeason = async (year) => {
    try {
        // Without a limit the API returns only the first 30 drivers.
        const data = await fetchErgast(`${year}/drivers.json?limit=100`);
        return data.DriverTable.Drivers;
    } catch (error) {
        console.error(`Error fetching drivers for ${year}:`, error);
        return [];
    }
};

export const getDriverComparisonStats = async (year, driverId) => {
    try {
        const base = `${year}/drivers/${driverId}`;
        const standingsData = await fetchErgast(`${base}/driverStandings.json`);
        const standing = standingsData.StandingsTable.StandingsLists[0]?.DriverStandings[0];

        const resultsData = await fetchErgast(`${base}/results.json?limit=100`);
        const races = resultsData.RaceTable.Races || [];
        const podiums = races.filter(r => parseInt(r.Results[0].position) <= 3).length;
        const fastestLaps = races.filter(r => r.Results[0].FastestLap?.rank === "1").length;

        const qualifyData = await fetchErgast(`${base}/qualifying.json?limit=100`);
        const qualifying = qualifyData.RaceTable.Races || [];
        const poles = qualifying.filter(q => parseInt(q.QualifyingResults[0].position) === 1).length;

        return {
            points: standing?.points || "0",
            wins: standing?.wins || "0",
            position: standing?.position || "N/A",
            podiums: podiums.toString(),
            poles: poles.toString(),
            fastestLaps: fastestLaps.toString(),
            team: standing?.Constructors[0]?.name || "N/A",
            number: standing?.Driver.permanentNumber || "N/A",
            code: standing?.Driver.code || (standing?.Driver.familyName || '???').substring(0, 3).toUpperCase(),
            nationality: standing?.Driver.nationality || ""
        };
    } catch (error) {
        console.error(`Error fetching comparison stats for ${driverId} in ${year}:`, error);
        return null;
    }
};

// F1's media CDN serves a generic "no photo available" silhouette icon for drivers it hasn't
// shot yet (e.g. brand-new rookies), rather than a 404 — so headshot_url is always present even
// when there's no real photo. That silhouette and every real photo happen to be resized to the
// same 93x93 dimensions, so pixel size can't tell them apart, but the flat silhouette compresses
// to ~700 bytes vs. ~4500+ bytes for an actual photo, so byte size is used as the filter instead.
const MIN_HEADSHOT_BYTES = 1500;

// Returns a map keyed by driver number AND by driver code (name_acronym) -> headshot_url,
// sourced from OpenF1 (Jolpi/Ergast has no image data at all).
export const getDriverHeadshots = async () => {
    try {
        const res = await fetch('https://api.openf1.org/v1/drivers?session_key=latest', { next: { revalidate: 86400 } });
        if (!res.ok) return {};
        const drivers = await res.json();

        const withRealPhotos = await Promise.all(drivers.map(async (d) => {
            if (!d.headshot_url) return null;
            try {
                const headRes = await fetch(d.headshot_url, { method: 'HEAD' });
                const size = parseInt(headRes.headers.get('content-length') || '0', 10);
                return size >= MIN_HEADSHOT_BYTES ? d : null;
            } catch {
                return null;
            }
        }));

        const map = {};
        withRealPhotos.forEach(d => {
            if (!d) return;
            if (d.driver_number != null) map[d.driver_number] = d.headshot_url;
            if (d.name_acronym) map[d.name_acronym] = d.headshot_url;
        });
        return map;
    } catch (error) {
        console.error('Error fetching driver headshots:', error);
        return {};
    }
};

export const getPracticeSessionResults = async (year, circuitName) => {
    try {
        // Find meeting key for the circuit
        const meetingsRes = await fetch(`https://api.openf1.org/v1/meetings?year=${year}`, { next: { revalidate: 86400 } });
        if (!meetingsRes.ok) return null;
        const meetings = await meetingsRes.json();

        // Find the matching meeting (simple substring match on circuit or location)
        const meeting = meetings.find(m =>
            m.circuit_short_name.toLowerCase().includes(circuitName.toLowerCase()) ||
            m.location.toLowerCase().includes(circuitName.toLowerCase()) ||
            circuitName.toLowerCase().includes(m.circuit_short_name.toLowerCase())
        );

        if (!meeting) return null;

        // Fetch sessions for this meeting
        const sessionsRes = await fetch(`https://api.openf1.org/v1/sessions?meeting_key=${meeting.meeting_key}`, { next: { revalidate: 86400 } });
        if (!sessionsRes.ok) return null;
        const sessions = await sessionsRes.json();

        const practiceSessions = sessions.filter(s => s.session_name.includes('Practice'));
        if (practiceSessions.length === 0) return null;

        const results = {};

        // Drivers info mapping (fetch once per meeting)
        let driversMap = {};

        for (const session of practiceSessions) {
            const lapsRes = await fetch(`https://api.openf1.org/v1/laps?session_key=${session.session_key}`, { next: { revalidate: 3600 } });
            if (!lapsRes.ok) continue;
            const laps = await lapsRes.json();

            if (laps.length === 0) continue;

            if (Object.keys(driversMap).length === 0) {
                // Fetch drivers for this session to get names/teams
                const driversRes = await fetch(`https://api.openf1.org/v1/drivers?session_key=${session.session_key}`, { next: { revalidate: 86400 } });
                if (driversRes.ok) {
                    const driversData = await driversRes.json();
                    driversData.forEach(d => {
                        driversMap[d.driver_number] = {
                            name: d.full_name || `${d.first_name} ${d.last_name}`,
                            team: d.team_name,
                            color: d.team_colour,
                            code: d.name_acronym
                        };
                    });
                }
            }

            // Find best lap per driver
            const bestLaps = {};
            laps.forEach(lap => {
                if (lap.lap_duration && (!bestLaps[lap.driver_number] || lap.lap_duration < bestLaps[lap.driver_number].lap_duration)) {
                    bestLaps[lap.driver_number] = lap;
                }
            });

            // Sort and take top 3
            const sortedDrivers = Object.values(bestLaps).sort((a, b) => a.lap_duration - b.lap_duration).slice(0, 3);

            // Format output
            results[session.session_name] = sortedDrivers.map((lap, index) => {
                const driverInfo = driversMap[lap.driver_number] || {};

                // Convert lap duration (seconds) to formatted time mm:ss.SSS
                const minutes = Math.floor(lap.lap_duration / 60);
                const seconds = (lap.lap_duration % 60).toFixed(3).padStart(6, '0');
                const timeString = `${minutes}:${seconds}`;

                return {
                    position: index + 1,
                    driver_number: lap.driver_number,
                    name: driverInfo.name || `Driver ${lap.driver_number}`,
                    team: driverInfo.team || 'Unknown',
                    code: driverInfo.code || '',
                    color: driverInfo.color ? `#${driverInfo.color}` : '#FFFFFF',
                    time: timeString
                };
            });
        }

        return Object.keys(results).length > 0 ? results : null;
    } catch (error) {
        console.error(`Error fetching practice sessions for ${circuitName} in ${year}:`, error);
        return null;
    }
};

export const getCircuitHistoricalResults = async (circuitId) => {
    try {
        const years = [2024, 2023, 2022, 2021, 2019];
        const results = await Promise.all(years.map(async (year) => {
            try {
                const res = await fetch(`https://api.jolpi.ca/ergast/f1/${year}/circuits/${circuitId}/results.json`, { next: { revalidate: 604800 } });
                if (!res.ok) return null;
                const data = await res.json();
                return data.MRData.RaceTable.Races[0] || null;
            } catch (e) { return null; }
        }));
        return results.filter(Boolean);
    } catch (error) {
        console.error(`Error fetching historical results for ${circuitId}:`, error);
        return [];
    }
};

export const getCircuitInsights = async (circuitId) => {
    if (!circuitId) return { noHistory: true };
    try {
        // One call: every race winner ever recorded at this circuit.
        const res = await fetch(`https://api.jolpi.ca/ergast/f1/circuits/${circuitId}/results/1.json?limit=100`, { next: { revalidate: 604800 } });
        if (!res.ok) throw new Error('not ok');
        const data = await res.json();
        const races = data.MRData?.RaceTable?.Races || [];
        if (races.length === 0) return { noHistory: true };

        const bySeasonAsc = [...races].sort((a, b) => parseInt(a.season) - parseInt(b.season));
        const firstRace = bySeasonAsc[0];
        const lastYearRace = races.find(r => r.season === '2025');

        const winsByConstructor = {};
        races.forEach(r => {
            const ctor = r.Results?.[0]?.Constructor;
            if (!ctor) return;
            if (!winsByConstructor[ctor.constructorId]) {
                winsByConstructor[ctor.constructorId] = { name: ctor.name, wins: 0 };
            }
            winsByConstructor[ctor.constructorId].wins += 1;
        });
        const mostSuccessfulConstructor = Object.values(winsByConstructor)
            .sort((a, b) => b.wins - a.wins)[0] || null;

        return {
            noHistory: false,
            firstHeld: firstRace.season,
            totalRacesRecorded: races.length,
            lastYearWinner: lastYearRace ? {
                name: `${lastYearRace.Results[0].Driver.givenName} ${lastYearRace.Results[0].Driver.familyName}`,
                team: lastYearRace.Results[0].Constructor.name,
            } : null,
            mostSuccessfulConstructor,
        };
    } catch (error) {
        console.error(`Error fetching circuit insights for ${circuitId}:`, error);
        return null;
    }
};

export const getDriverForm = async (driverId) => {
    try {
        const res = await fetch(`https://api.jolpi.ca/ergast/f1/current/drivers/${driverId}/results.json?limit=5`, { next: { revalidate: 86400 } });
        if (!res.ok) return [];
        const data = await res.json();
        return data.MRData.RaceTable.Races || [];
    } catch (error) {
        console.error(`Error fetching form for ${driverId}:`, error);
        return [];
    }
};

export const calculateRaceProbabilities = (drivers, historicalResults, currentStandings) => {
    if (!drivers || !currentStandings) return [];

    const results = drivers.map(driver => {
        let score = 0;
        const standing = currentStandings.find(s => s.Driver.driverId === driver.driverId);
        const points = standing ? parseInt(standing.points) : 0;

        // Form score based on current points
        score += (points / 500) * 50;

        // History score
        const trackHistory = historicalResults.map(race => {
            const result = race.Results.find(r => r.Driver.driverId === driver.driverId);
            if (!result) return 0;
            const pos = parseInt(result.position);
            if (pos === 1) return 25;
            if (pos <= 3) return 15;
            if (pos <= 10) return 5;
            return 0;
        });

        const historyScore = trackHistory.length > 0
            ? (trackHistory.reduce((a, b) => a + b, 0) / (trackHistory.length * 25)) * 40
            : 10;

        score += historyScore;

        // Random variance (The "F1 factor")
        score += Math.random() * 10;

        return {
            driverId: driver.driverId,
            name: driver.familyName.toUpperCase(),
            team: standing?.Constructors[0]?.name || "N/A",
            score: Math.min(98, Math.max(2, Math.round(score)))
        };
    });

    return results.sort((a, b) => b.score - a.score);
};
