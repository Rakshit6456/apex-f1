import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendar2027 } from '../app/data/calendar2027.js';
import { addDays, daysUntil } from '../app/utils/race.js';

test('dates shift across months', () => {
    assert.equal(addDays('2027-08-01', -2), '2027-07-30');
});

test('days to a race are counted by calendar day', () => {
    assert.equal(daysUntil({ date: '2027-03-14' }, new Date('2026-12-07T18:00:00Z')), 97);
    assert.equal(daysUntil({ date: '2027-03-14' }, new Date('2027-03-14T10:00:00Z')), 0);
});

test('the announced 2027 calendar has 24 rounds and 10 sprints, in order', () => {
    assert.equal(calendar2027.length, 24);
    assert.equal(calendar2027.filter(race => race.Sprint).length, 10);
    const dates = calendar2027.map(race => race.date);
    assert.deepEqual(dates, [...dates].sort());
});
