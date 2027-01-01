import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysToRace, nextRaceProps, nextRaceTimeline, standingsProps } from '../src/widgets/widgetData.ts';

const race = (raceName, date, time) => ({
    raceName, date, time, round: '1', season: '2027',
    Circuit: { Location: { locality: 'Sakhir', country: 'Bahrain' } },
});
// Local noon, so the tests hold in any time zone.
const noon = (month, day) => new Date(2027, month - 1, day, 12);

test('days are counted on the local calendar', () => {
    const untimed = race('Bahrain Grand Prix', '2027-03-14');
    assert.equal(daysToRace(untimed, noon(3, 10)), 4);
    assert.equal(daysToRace(untimed, new Date(2027, 2, 13, 23, 59)), 1);
    assert.equal(daysToRace(untimed, noon(3, 14)), 0);
});

test('the widget counts down, then says it is race day', () => {
    const races = [race('Bahrain Grand Prix', '2027-03-14')];
    const before = nextRaceProps(races, noon(3, 12));
    assert.deepEqual([before.name, before.count, before.caption], ['Bahrain GP', '2', 'DAYS TO GO']);
    assert.equal(nextRaceProps(races, noon(3, 13)).caption, 'DAY TO GO');
    assert.equal(nextRaceProps(races, noon(3, 14)).count, 'RACE');
});

test('the timeline moves to the next race when one ends', () => {
    const start = noon(3, 14);
    const time = start.toISOString().slice(11, 19) + 'Z';
    const races = [race('Bahrain Grand Prix', start.toISOString().slice(0, 10), time), race('Saudi Arabian Grand Prix', '2027-03-21')];
    const timeline = nextRaceTimeline(races, noon(3, 13));

    const dates = timeline.map(entry => entry.date.getTime());
    assert.deepEqual(dates, [...dates].sort((a, b) => a - b));
    const change = timeline.find(entry => entry.props.name === 'Saudi Arabian GP');
    assert.equal(change.date.getTime(), start.getTime() + 3 * 3600_000);
});

test('no race left is not an error', () => {
    assert.equal(nextRaceProps([], noon(12, 31)).name, 'Season complete');
});

test('the standings widget holds five rows', () => {
    const entries = Array.from({ length: 8 }, (_, i) => ({
        position: String(i + 1), points: String(100 - i), wins: '0',
        Driver: { driverId: `d${i}`, familyName: `Driver${i}` },
        Constructors: [{ name: 'Ferrari' }],
    }));
    const { title, rows } = standingsProps({ round: '23', entries }, 2026);
    assert.equal(title, '2026 · ROUND 23');
    assert.equal(rows.length, 5);
    assert.deepEqual(rows[0], { position: '1', code: 'DRI', name: 'Driver0', points: '100', color: '#E80020' });
});
