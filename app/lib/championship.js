// Pure championship maths, shared by the server page and the calculator in the browser.
// The extension lets the tests load this file in plain Node.
import { hasRaceFinished } from '../utils/race.js';

export const POINTS = {
    race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
    sprint: [8, 7, 6, 5, 4, 3, 2, 1],
};

// A constructor can fill the top two places.
export const maxPoints = (type, kind) =>
    POINTS[type][0] + (kind === 'constructors' ? POINTS[type][1] : 0);

// countback[i] = number of Grand Prix finishes in position i + 1, which breaks ties.
const addFinish = (countback, position) => {
    countback[position - 1] = (countback[position - 1] || 0) + 1;
};

export const compareEntries = (a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const length = Math.max(a.countback.length, b.countback.length);
    for (let i = 0; i < length; i++) {
        const difference = (b.countback[i] || 0) - (a.countback[i] || 0);
        if (difference) return difference;
    }
    return 0;
};

const roundPoints = (value) => Math.round(value * 100) / 100;

// Turns a season's results into cumulative points per round for drivers and constructors.
export function buildSeason({ races, sprints }) {
    const rounds = new Map();
    const addRound = (race, key, results) => {
        const round = Number(race.round);
        if (!rounds.has(round)) rounds.set(round, { round, name: race.raceName, race: [], sprint: [] });
        rounds.get(round)[key] = results;
    };
    races.forEach(race => addRound(race, 'race', race.Results));
    sprints.forEach(race => addRound(race, 'sprint', race.SprintResults));
    const ordered = [...rounds.values()].sort((a, b) => a.round - b.round);

    const drivers = new Map();
    const constructors = new Map();

    const entryFor = (map, id, details) => {
        if (!map.has(id)) {
            map.set(id, { id, points: 0, countback: [], history: new Array(ordered.length).fill(0) });
        }
        return Object.assign(map.get(id), details);
    };

    ordered.forEach((round, index) => {
        [...round.sprint.map(r => [r, 'sprint']), ...round.race.map(r => [r, 'race'])].forEach(([result, type]) => {
            const { Driver, Constructor } = result;
            // The latest result decides which team a driver is shown with.
            const driver = entryFor(drivers, Driver.driverId, {
                name: `${Driver.givenName} ${Driver.familyName}`,
                shortName: Driver.familyName,
                code: Driver.code || Driver.familyName.slice(0, 3).toUpperCase(),
                teamId: Constructor.constructorId,
                team: Constructor.name,
            });
            const constructor = entryFor(constructors, Constructor.constructorId, {
                name: Constructor.name,
                shortName: Constructor.name.replace(/ F1 Team$/, ''),
                code: Constructor.name.replace(/ F1 Team$/, ''),
            });

            const points = Number(result.points) || 0;
            const classified = /^\d+$/.test(result.positionText);
            [driver, constructor].forEach(entry => {
                entry.points = roundPoints(entry.points + points);
                if (type === 'race' && classified) addFinish(entry.countback, Number(result.positionText));
            });
        });

        [drivers, constructors].forEach(map => map.forEach(entry => { entry.history[index] = entry.points; }));
    });

    return {
        rounds: ordered.map(({ round, name }) => ({ round, name })),
        drivers: [...drivers.values()].sort(compareEntries),
        constructors: [...constructors.values()].sort(compareEntries),
        completed: {
            race: ordered.filter(r => r.race.length).map(r => r.round),
            sprint: ordered.filter(r => r.sprint.length).map(r => r.round),
        },
    };
}

// Sessions on the calendar that have no results yet, in the order they are run.
export function remainingEvents(schedule, completed) {
    return schedule.flatMap(race => {
        const round = Number(race.round);
        const events = [];
        if (race.Sprint && !completed.sprint.includes(round) && !completed.race.includes(round)) {
            events.push({ key: `${round}-sprint`, round, type: 'sprint', raceName: race.raceName, date: race.Sprint.date });
        }
        if (!completed.race.includes(round)) {
            events.push({ key: `${round}-race`, round, type: 'race', raceName: race.raceName, date: race.date });
        }
        return events;
    });
}

// Standings after applying the chosen finishing orders. picks[eventKey][i] is the
// driver finishing in position i + 1, or empty if not chosen.
export function projectStandings(entries, events, picks, kind, drivers) {
    const teamOf = Object.fromEntries(drivers.map(d => [d.id, d.teamId]));
    const projected = new Map(entries.map((entry, index) => [
        entry.id,
        { ...entry, countback: [...entry.countback], currentPosition: index + 1, gained: 0 },
    ]));

    events.forEach(event => {
        (picks[event.key] || []).forEach((driverId, index) => {
            const entry = projected.get(kind === 'drivers' ? driverId : teamOf[driverId]);
            if (!entry) return;
            const points = POINTS[event.type][index] || 0;
            entry.points = roundPoints(entry.points + points);
            entry.gained = roundPoints(entry.gained + points);
            if (event.type === 'race') addFinish(entry.countback, index + 1);
        });
    });

    return [...projected.values()].sort(compareEntries);
}

// The limits of where each entry can still finish. These bounds are per entry:
// not every combination of them can happen at the same time.
export function outlook(entries, events, kind) {
    // The best an entry could do: win (for a team, finish first and second) every event.
    const bestCase = (entry) => {
        const countback = [...entry.countback];
        let points = entry.points;
        events.forEach(event => {
            points += maxPoints(event.type, kind);
            if (event.type !== 'race') return;
            addFinish(countback, 1);
            if (kind === 'constructors') addFinish(countback, 2);
        });
        return { ...entry, points: roundPoints(points), countback };
    };
    const ceilings = entries.map(bestCase);

    return Object.fromEntries(entries.map((entry, i) => {
        const others = entries.map((_, j) => j).filter(j => j !== i);
        // Ahead even if this entry takes every point left.
        const best = 1 + others.filter(j => compareEntries(entries[j], ceilings[i]) < 0).length;
        // Able to get ahead if this entry scores nothing more.
        const worst = events.length
            ? 1 + others.filter(j => compareEntries(ceilings[j], entry) < 0).length
            : i + 1;
        const status = worst === 1 ? 'champion' : best === 1 ? 'contender' : 'out';
        return [entry.id, { maxPoints: ceilings[i].points, best, worst, status }];
    }));
}

// The drivers' or constructors' champion, or null until the last race has been run
// and the official standings include it. standings: { round, entries }
export function crownedChampion(schedule, standings, now = new Date()) {
    const last = schedule.at(-1);
    if (!last || !hasRaceFinished(last, now) || Number(standings.round) !== Number(last.round)) return null;

    const [first, second] = standings.entries;
    if (!first) return null;
    return {
        entry: first,
        runnerUp: second || null,
        margin: second ? roundPoints(first.points - second.points) : null,
        rounds: Number(last.round),
    };
}

// The first round after which nobody could still catch the champion on points.
export function clinchRound(season, schedule, kind) {
    const [champion, ...others] = season[kind];
    if (!champion) return null;

    return season.rounds.find(({ round }, index) => {
        const left = schedule
            .filter(race => Number(race.round) > round)
            .reduce((sum, race) => sum + maxPoints('race', kind) + (race.Sprint ? maxPoints('sprint', kind) : 0), 0);
        return others.every(other => champion.history[index] > other.history[index] + left);
    }) || null;
}
