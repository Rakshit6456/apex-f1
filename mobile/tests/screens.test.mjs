import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { replayIndex } from '../src/data/replayIndex.js';
import { buildSeason } from '../src/lib/championship.js';
import { qualifyingRecord, raceRecord, roundByRound } from '../src/lib/headToHead.js';
import { FEEDS, parseFeed, timeAgo } from '../src/lib/newsFeed.js';
import { advance, buildTimeline, carAt, pointOnTrack, runningOrder, smoothTrack, timeAt } from '../src/lib/replay.js';
import { mergePages, seasonTotals, slimRace } from '../src/lib/results.js';
import { standings2026 } from '../src/data/standings2026.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../src/data/${path}`, import.meta.url)));
const season = read('results2026.json');
const row = (id, position) => ({
  position: String(position), positionText: String(position), points: '1',
  Driver: { driverId: id, givenName: id, familyName: id }, Constructor: { constructorId: 't', name: 'T' },
});
const page = (total, races) => ({ total: String(total), RaceTable: { Races: races } });

test('a race split across two pages is joined, and a partial season is refused', () => {
  const pages = [
    page(3, [{ round: '2', Results: [row('a', 1)] }]),
    page(3, [{ round: '2', Results: [row('b', 2)] }, { round: '1', Results: [row('a', 1)] }]),
  ];
  const races = mergePages(pages, 'Results');
  assert.deepEqual(races.map(race => [race.round, race.Results.length]), [['1', 1], ['2', 2]]);
  assert.equal(pages[0].RaceTable.Races[0].Results.length, 1, 'the input is left alone');
  assert.throws(() => mergePages([page(5, [{ round: '1', Results: [row('a', 1)] }])], 'Results'), /expected 5 rows/);
  assert.deepEqual(mergePages([page(0, [])], 'SprintResults'), []);
});

test('slimming keeps results without a time or fastest lap valid', () => {
  const [result] = slimRace({ round: '1', Results: [row('a', 1)] }, 'Results').Results;
  assert.ok(!('Time' in result) && !('FastestLap' in result));
});

test('the bundled season gives the wins in the official standings', () => {
  const built = buildSeason(season);
  assert.equal(built.rounds.length, 23);
  for (const official of standings2026.drivers) {
    const driver = built.drivers.find(d => d.id === official.Driver.driverId);
    assert.equal(driver.countback[0] || 0, Number(official.wins), official.Driver.driverId);
  }
  const podiums = standings2026.drivers.reduce((sum, d) => sum + seasonTotals(season.races, d.Driver.driverId).podiums, 0);
  assert.equal(podiums, 23 * 3);
});

test('head-to-head totals agree with the season', () => {
  const ids = standings2026.drivers.slice(0, 2).map(d => d.Driver.driverId);
  const built = buildSeason(season);
  const rounds = roundByRound(built, season.races, ids, null);
  ids.forEach((id, side) => assert.equal(rounds.at(-1).drivers[side].total, built.drivers.find(d => d.id === id).points));
  const record = raceRecord(season.races, ids);
  assert.equal(record.wins[0] + record.wins[1], record.counted);
  assert.deepEqual(qualifyingRecord([{ 1: 1, 2: 5 }, { 1: 2, 3: 1 }]), { wins: [1, 0], counted: 1, notShared: 2 });
});

test('every replay plays from the grid to the classification', () => {
  for (const { season: year, round } of replayIndex) {
    const replay = read(`replays/${year}-${round}.json`);
    const timeline = buildTimeline(replay);
    const path = smoothTrack(replay.track);
    const size = replay.drivers.length;
    for (let step = 0; step <= replay.totalLaps + 1; step++) {
      const order = runningOrder(replay, step);
      assert.equal(new Set(order.map(r => r.position)).size, size, `round ${round}, step ${step}`);
      for (const driver of replay.drivers) {
        const car = carAt(driver, timeline.ends[driver.id], timeAt(timeline, step), size);
        if (car) assert.ok(pointOnTrack(path, car.progress).every(Number.isFinite), `round ${round}, step ${step}, ${driver.id}`);
      }
    }
    let clock = 0;
    for (let i = 0; i < 20_000 && clock < replay.totalLaps + 1; i++) {
      const next = advance(timeline, clock, 1);
      assert.ok(next > clock);
      clock = next;
    }
    assert.equal(clock, replay.totalLaps + 1);
  }
});

test('news is parsed, cleaned and filtered', () => {
  const item = (title, category, date) => `<item><title><![CDATA[${title}]]></title><link>https://example.com/${date}</link>
    <description>&lt;b&gt;x&lt;/b&gt; <p>Fast &amp; close</p> <a class='more' href='#'>Keep reading</a></description>
    <category><![CDATA[${category}]]></category><pubDate>${date} Dec 2026 10:00:00 GMT</pubDate>
    <enclosure url="https://example.com/a.jpg?x=1&amp;y=2" type="image/jpeg"/></item>`;
  const feed = FEEDS.find(f => f.name === 'The Race');
  const articles = parseFeed(item('Old &#8217; one', 'Formula 1', '01') + item('Bike', 'MotoGP', '02') + item('New', 'Formula 1', '03'), feed);
  assert.deepEqual(articles.map(a => a.title), ['New', 'Old ’ one']);
  assert.equal(articles[0].image, 'https://example.com/a.jpg?x=1&y=2');
  assert.ok(!articles[0].description.includes('Keep reading'));
  assert.ok(articles[0].description.endsWith('Fast & close'));
  assert.deepEqual(parseFeed('<html>blocked</html>', feed), []);
  assert.equal(timeAgo(0), '');
  assert.equal(timeAgo(1000, 1000 + 3 * 3600_000), '3 h ago');
  assert.equal(timeAgo(1000, 1000 + 25 * 3600_000), '1 day ago');
});
