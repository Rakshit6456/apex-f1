// Pure helpers for race results in the Jolpi/Ergast shape.

// Keeps only the fields the app shows, so a whole season fits in the phone's storage.
export const slimRace = (race, key) => ({
  season: race.season,
  round: race.round,
  raceName: race.raceName,
  date: race.date,
  Circuit: race.Circuit,
  [key]: race[key].map(result => ({
    number: result.number,
    position: result.position,
    positionText: result.positionText,
    points: result.points,
    grid: result.grid,
    laps: result.laps,
    status: result.status,
    Driver: {
      driverId: result.Driver.driverId,
      code: result.Driver.code,
      givenName: result.Driver.givenName,
      familyName: result.Driver.familyName,
    },
    Constructor: { constructorId: result.Constructor.constructorId, name: result.Constructor.name },
    ...(result.Time && { Time: { time: result.Time.time } }),
    ...(result.FastestLap && {
      FastestLap: { rank: result.FastestLap.rank, lap: result.FastestLap.lap, Time: { time: result.FastestLap.Time?.time } },
    }),
  })),
});

// The API pages results by row, so one race can be split across two pages. Refuses a
// partial season, which would give wrong totals.
export function mergePages(pages, key) {
  const races = new Map();
  let received = 0;
  for (const page of pages) {
    for (const race of page.RaceTable.Races) {
      received += race[key].length;
      const existing = races.get(race.round);
      if (existing) existing[key].push(...race[key]);
      else races.set(race.round, { ...race, [key]: [...race[key]] });
    }
  }
  const total = Number(pages.at(-1)?.total) || 0;
  if (received !== total) throw new Error(`expected ${total} rows, received ${received}`);
  return [...races.values()].sort((a, b) => Number(a.round) - Number(b.round));
}

// A driver's season in numbers, from every race result of that season.
export function seasonTotals(races, driverId) {
  const results = races.flatMap(race => race.Results.filter(r => r.Driver.driverId === driverId));
  return {
    podiums: results.filter(r => Number(r.position) <= 3).length,
    fastestLaps: results.filter(r => r.FastestLap?.rank === '1').length,
    team: results.at(-1)?.Constructor.name ?? '',
    number: results.at(-1)?.number ?? '',
  };
}
