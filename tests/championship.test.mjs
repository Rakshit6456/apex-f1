import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildSeason, clinchRound, compareEntries, crownedChampion,
    maxPoints, outlook, projectStandings, remainingEvents,
} from '../app/lib/championship.js';

const result = (driverId, teamId, position, points) => ({
    Driver: { driverId, givenName: driverId, familyName: driverId },
    Constructor: { constructorId: teamId, name: teamId },
    positionText: String(position),
    points: String(points),
});
const entry = (id, points, countback = []) => ({ id, points, countback });
const race = (round, extra = {}) => ({ round: String(round), raceName: `Race ${round}`, date: `2026-0${round}-01`, time: '12:00:00Z', ...extra });

test('a team can score for first and second', () => {
    assert.equal(maxPoints('race', 'drivers'), 25);
    assert.equal(maxPoints('race', 'constructors'), 43);
    assert.equal(maxPoints('sprint', 'constructors'), 15);
});

test('level points are split by wins, then second places', () => {
    const sorted = [entry('a', 50, [0, 2]), entry('b', 50, [1]), entry('c', 50, [0, 1])].sort(compareEntries);
    assert.deepEqual(sorted.map(e => e.id), ['b', 'a', 'c']);
});

test('season totals add sprints to Grands Prix', () => {
    const season = buildSeason({
        races: [
            { round: '1', Results: [result('a', 'x', 1, 25), result('b', 'x', 2, 18)] },
            { round: '2', Results: [result('b', 'x', 1, 25), result('a', 'x', 'R', 0)] },
        ],
        sprints: [{ round: '2', SprintResults: [result('a', 'x', 1, 8)] }],
    });
    const [first, second] = season.drivers;

    assert.deepEqual([first.id, first.points, first.history], ['b', 43, [18, 43]]);
    assert.deepEqual([second.id, second.points, second.history], ['a', 33, [25, 33]]);
    // Neither a sprint win nor a retirement counts towards a tie-break.
    assert.deepEqual(second.countback, [1]);
    assert.equal(season.constructors[0].points, 76);
});

test('only sessions without results remain', () => {
    const events = remainingEvents([race(1), race(2, { Sprint: { date: '2026-01-31' } })], { race: [1], sprint: [] });
    assert.deepEqual(events.map(e => e.key), ['2-sprint', '2-race']);
});

test('predicted results move the standings', () => {
    const drivers = [{ ...entry('a', 20), teamId: 'x' }, { ...entry('b', 10), teamId: 'y' }];
    const table = projectStandings(drivers, [{ key: '1-race', type: 'race' }], { '1-race': ['b', 'a'] }, 'drivers', drivers);
    assert.deepEqual(table.map(e => [e.id, e.points, e.gained]), [['a', 38, 18], ['b', 35, 25]]);
});

test('outlook tells a champion from a contender', () => {
    const open = outlook([entry('a', 30), entry('b', 10)], [{ type: 'race' }], 'drivers');
    assert.equal(open.a.status, 'contender');
    assert.equal(open.b.status, 'contender');

    const settled = outlook([entry('a', 40), entry('b', 10)], [{ type: 'race' }], 'drivers');
    assert.equal(settled.a.status, 'champion');
    assert.equal(settled.b.status, 'out');
});

test('a champion is named only once the standings include the last race', () => {
    const schedule = [race(1), race(2)];
    const entries = [{ points: '100' }, { points: '90.5' }];
    const after = new Date('2026-03-01');

    assert.equal(crownedChampion(schedule, { round: '1', entries }, after), null);
    assert.equal(crownedChampion(schedule, { round: '2', entries }, new Date('2026-01-15')), null);
    assert.equal(crownedChampion(schedule, { round: '2', entries }, after).margin, 9.5);
});

test('the title is sealed at the first round nobody can answer', () => {
    const season = {
        rounds: [{ round: 1 }, { round: 2 }, { round: 3 }],
        drivers: [{ history: [25, 50, 50] }, { history: [0, 0, 25] }],
    };
    assert.equal(clinchRound(season, [race(1), race(2), race(3)], 'drivers').round, 2);
});
