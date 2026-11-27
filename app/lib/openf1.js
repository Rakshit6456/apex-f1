import 'server-only';
import { unstable_cache } from 'next/cache';
import { request, requestJson } from './http';

// OpenF1 is an optional extra. It blocks free access while a session is live, so
// everything here must be allowed to fail without taking a page down with it.
// These helpers cache their small summaries, not the very large raw responses,
// and they throw on failure so that failures are never cached.
const BASE = process.env.OPENF1_BASE_URL || 'https://api.openf1.org/v1';

// OpenF1 answers 404 when a query matches nothing, such as a session not yet run.
const openf1 = async (path, revalidate) => {
    try {
        return await requestJson(`${BASE}/${path}`, { revalidate });
    } catch (error) {
        if (error.status === 404) return [];
        throw error;
    }
};

const formatLap = (duration) => {
    const minutes = Math.floor(duration / 60);
    return `${minutes}:${(duration % 60).toFixed(3).padStart(6, '0')}`;
};

// Top three of each practice session held between the two dates of a race weekend.
const loadPractice = unstable_cache(async (year, firstDay, raceDay) => {
    const sessions = await openf1(`sessions?year=${year}&session_type=Practice`);
    const weekend = sessions.filter(session => {
        const day = session.date_start?.slice(0, 10);
        const started = Date.parse(session.date_start) <= Date.now();
        return started && day >= firstDay && day <= raceDay;
    });

    const results = [];
    let drivers = null;

    // One at a time: OpenF1 has a tight rate limit and lap files are large.
    for (const session of weekend) {
        const laps = await openf1(`laps?session_key=${session.session_key}`);
        const best = {};
        laps.forEach(lap => {
            if (!lap.lap_duration) return;
            const current = best[lap.driver_number];
            if (!current || lap.lap_duration < current) best[lap.driver_number] = lap.lap_duration;
        });
        const fastest = Object.entries(best).sort((a, b) => a[1] - b[1]).slice(0, 3);
        if (fastest.length === 0) continue;

        drivers ??= await openf1(`drivers?session_key=${session.session_key}`);
        results.push({
            name: session.session_name,
            top: fastest.map(([number, duration], index) => {
                const driver = drivers.find(d => String(d.driver_number) === number);
                return {
                    position: index + 1,
                    number,
                    name: driver?.full_name || `Driver ${number}`,
                    team: driver?.team_name || 'Unknown',
                    color: driver?.team_colour ? `#${driver.team_colour}` : '#FFFFFF',
                    time: formatLap(duration),
                };
            }),
        });
    }
    return results;
}, ['openf1-practice'], { revalidate: 3600 });

// data: [] when OpenF1 has nothing for the weekend
export async function getPracticeResults(year, race) {
    // OpenF1 starts in 2023, and older schedules carry no practice dates.
    if (year < 2023) return { data: [], source: 'live' };

    const firstDay = race.FirstPractice?.date
        || new Date(Date.parse(race.date) - 3 * 86400000).toISOString().slice(0, 10);
    try {
        return { data: await loadPractice(year, firstDay, race.date), source: 'live' };
    } catch (error) {
        console.error(`[openf1] practice for ${race.raceName}: ${error.message}`);
        return { data: [], source: 'unavailable' };
    }
}

// F1's media CDN serves a generic silhouette for drivers it has not photographed,
// rather than a 404. It is far smaller (~700 bytes) than any real photo (~4500+).
const MIN_HEADSHOT_BYTES = 1500;

const loadHeadshots = unstable_cache(async () => {
    const drivers = await openf1('drivers?session_key=latest');
    const photos = {};
    await Promise.all(drivers.map(async (driver) => {
        if (!driver.headshot_url || !driver.name_acronym) return;
        try {
            const { headers } = await request(driver.headshot_url, { method: 'HEAD' });
            if (Number(headers.get('content-length')) >= MIN_HEADSHOT_BYTES) {
                photos[driver.name_acronym] = driver.headshot_url;
            }
        } catch {
            // A single missing photo falls back to the driver's number.
        }
    }));
    return photos;
}, ['openf1-headshots'], { revalidate: 86400 });

// Keyed by driver code. Missing photos are cosmetic, so failure is just an empty map.
export async function getDriverHeadshots() {
    try {
        return await loadHeadshots();
    } catch (error) {
        console.error(`[openf1] headshots: ${error.message}`);
        return {};
    }
}

// Safety car deployments keyed by race date. {} when unavailable.
export async function getSafetyCarCounts(year, dates) {
    const counts = {};
    try {
        const sessions = await openf1(`sessions?year=${year}&session_name=Race`, 86400);
        for (const date of dates) {
            const session = sessions.find(s => s.date_start?.startsWith(date));
            if (!session) continue;
            const messages = await openf1(`race_control?session_key=${session.session_key}`, 86400);
            counts[date] = messages.filter(m => m.category === 'SafetyCar' && /DEPLOYED/i.test(m.message || '')).length;
        }
    } catch (error) {
        console.error(`[openf1] safety cars: ${error.message}`);
    }
    return counts;
}
