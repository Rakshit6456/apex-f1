// Pure helpers for the race replay. A "step" is a point on the timeline:
// 0 is the starting grid, 1..totalLaps are laps, and totalLaps + 1 is the classification.
import { isRetirement } from '../utils/race';

// One clearly separate colour per team, chosen for a dark background. Teammates share
// a colour, so every dot is also labelled with the driver's code.
const TEAM_COLORS = {
    mercedes: '#27F4D2',
    ferrari: '#E80020',
    mclaren: '#FF8000',
    red_bull: '#2F5BFF',
    williams: '#4DB8FF',
    rb: '#A66BFF',
    alpine: '#FF87BC',
    aston_martin: '#00905F',
    haas: '#FFFFFF',
    audi: '#B5E61D',
    cadillac: '#A47148',
};

export const replayColor = (teamId) => TEAM_COLORS[teamId] || '#9CA3AF';

export const TYRES = {
    SOFT: { letter: 'S', name: 'Soft', color: '#E10600', ink: '#FFFFFF' },
    MEDIUM: { letter: 'M', name: 'Medium', color: '#FFD12E', ink: '#111111' },
    HARD: { letter: 'H', name: 'Hard', color: '#F0F0F0', ink: '#111111' },
    INTERMEDIATE: { letter: 'I', name: 'Intermediate', color: '#43B02A', ink: '#111111' },
    WET: { letter: 'W', name: 'Wet', color: '#0067AD', ink: '#FFFFFF' },
    UNKNOWN: { letter: '?', name: 'Unknown', color: '#555555', ink: '#FFFFFF' },
};

export const isClassified = (driver) => /^\d+$/.test(driver.classified);

// A grid slot of 0 is a pit lane start, drawn behind the last grid slot.
export const gridPosition = (driver, fieldSize) => driver.grid || fieldSize;

export function tyreAt(driver, lap) {
    const onLap = Math.max(lap, 1);
    const stint = driver.stints?.findLast(s => s.from <= onLap);
    if (!stint) return null;
    // Age counts the laps run on this set, including those before the race.
    const age = stint.age === null ? null : stint.age + Math.max(0, lap - stint.from + 1);
    return { ...TYRES[stint.tyre], age };
}

export const safetyCarAt = (replay, lap) =>
    replay.safetyCars?.find(period => lap >= period.from && lap <= period.to) || null;

// The order of the field at a step, with what each driver is doing.
export function runningOrder(replay, step) {
    const { drivers, totalLaps } = replay;
    const size = drivers.length;

    if (step > totalLaps) {
        const road = Object.fromEntries(runningOrder(replay, totalLaps).map(row => [row.driver.id, row]));
        return [...drivers]
            .sort((a, b) => a.finish - b.finish)
            .map(driver => ({
                driver,
                position: driver.finish,
                state: isClassified(driver) ? 'classified' : 'unclassified',
                // Places differing from the order on the road at the flag.
                change: isRetirement(road[driver.id].driver.status) ? 0 : road[driver.id].position - driver.finish,
            }));
    }

    const rows = drivers.map(driver => {
        if (step === 0) {
            return { driver, state: 'grid', key: [0, gridPosition(driver, size), driver.finish] };
        }
        if (driver.positions.length >= step) {
            return { driver, state: 'running', key: [0, driver.positions[step - 1]] };
        }
        if (driver.status === 'Did not start') return { driver, state: 'dns', key: [3, driver.finish] };
        if (isRetirement(driver.status)) return { driver, state: 'out', key: [2, -driver.positions.length, driver.finish] };
        // Lapped cars take the flag having completed fewer laps than the winner.
        return { driver, state: 'finished', lapsDown: totalLaps - driver.positions.length, key: [1, driver.finish] };
    });

    return rows
        .sort((a, b) => {
            for (let i = 0; i < Math.max(a.key.length, b.key.length); i++) {
                const difference = (a.key[i] ?? 0) - (b.key[i] ?? 0);
                if (difference) return difference;
            }
            return 0;
        })
        .map((row, index) => ({ ...row, position: index + 1 }));
}

export const formatLapTime = (seconds) => {
    if (seconds === null || seconds === undefined) return '—';
    const minutes = Math.floor(seconds / 60);
    const rest = (seconds % 60).toFixed(3).padStart(6, '0');
    return minutes ? `${minutes}:${rest}` : (seconds % 60).toFixed(3);
};

// ── Timing for the track map ──────────────────────────────────────────────────

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

// Elapsed race time at the end of every lap for every driver, in seconds.
export function buildTimeline(replay) {
    const { drivers, totalLaps } = replay;
    const typical = median(drivers.flatMap(d => d.times.filter(Boolean)));
    const raw = Object.fromEntries(drivers.map(driver => {
        let total = 0;
        return [driver.id, driver.times.map(time => (total += time || typical))];
    }));

    // The leader at the end of each lap sets the race clock.
    const leader = Array.from({ length: totalLaps }, (_, i) =>
        Math.min(...drivers.filter(d => raw[d.id].length > i).map(d => raw[d.id][i])));

    // A suspended race leaves one enormous lap. Skip the standstill for everyone.
    const stoppages = leader
        .map((end, i) => ({ start: leader[i - 1] || 0, length: end - (leader[i - 1] || 0) }))
        .filter(lap => lap.length > typical * 3)
        .map(lap => ({ start: lap.start, excess: lap.length - typical }));
    const racing = (time) => time - stoppages.reduce(
        (sum, stop) => sum + Math.min(Math.max(time - stop.start, 0), stop.excess), 0);

    const ends = Object.fromEntries(Object.entries(raw).map(([id, times]) => [id, times.map(racing)]));
    const clock = [0, ...leader.map(racing)];
    const lastFinish = Math.max(...drivers
        .filter(d => !isRetirement(d.status) && ends[d.id].length)
        .map(d => ends[d.id].at(-1)));

    return { ends, clock, lastFinish };
}

// Converts a point on the replay timeline (3.5 = half way round lap 4) to race time.
export function timeAt({ clock, lastFinish }, position) {
    const laps = clock.length - 1;
    // After the leader finishes, the last step lets everyone else reach the flag.
    if (position >= laps) return clock[laps] + Math.min(position - laps, 1) * (lastFinish - clock[laps] + 1);
    const lap = Math.floor(position);
    return clock[lap] + (position - lap) * (clock[lap + 1] - clock[lap]);
}

// How far round its current lap a car is (0 to 1), or null once it has left the track.
export function carAt(driver, ends, time, fieldSize) {
    if (!ends.length) return time === 0 && driver.status !== 'Did not start'
        ? { lap: 0, progress: -0.004 * gridPosition(driver, fieldSize) } : null;

    let lap = 0;
    while (lap < ends.length && ends[lap] <= time) lap++;
    if (lap === ends.length) {
        return isRetirement(driver.status) ? null : { lap, progress: 0, finished: true };
    }
    const start = lap ? ends[lap - 1] : 0;
    let progress = (time - start) / (ends[lap] - start);
    // On the first lap, cars begin lined up behind the line in grid order.
    if (lap === 0) progress -= 0.004 * gridPosition(driver, fieldSize) * (1 - progress);
    return { lap, progress };
}

// The [x, y] on the outline reached after the given share of a lap.
export function pointOnTrack(track, progress) {
    const share = ((progress % 1) + 1) % 1;
    let low = 0;
    let high = track.length - 1;
    while (low < high) {
        const middle = (low + high) >> 1;
        if (track[middle][2] < share) low = middle + 1;
        else high = middle;
    }
    // Close the loop between the last sample and the first.
    const next = track[low][2] >= share ? track[low] : [track[0][0], track[0][1], 1];
    const previous = track[low][2] >= share
        ? track[low - 1] || [track.at(-1)[0], track.at(-1)[1], track.at(-1)[2] - 1]
        : track[low];
    const length = next[2] - previous[2];
    const part = length > 0 ? (share - previous[2]) / length : 0;
    return [previous[0] + (next[0] - previous[0]) * part, previous[1] + (next[1] - previous[1]) * part];
}
