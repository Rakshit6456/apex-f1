// Pure comparison of two drivers over one season.

const isClassified = (result) => /^\d+$/.test(result.positionText);

const finishLabel = (result) => {
    if (!result) return '—';
    if (isClassified(result)) return `P${result.position}`;
    return result.status === 'Did not start' ? 'DNS' : 'DNF';
};

// Who finished ahead, counting only races in which both drivers were classified.
export function raceRecord(races, ids) {
    const record = { wins: [0, 0], counted: 0, unclassified: 0, notShared: 0 };

    races.forEach(race => {
        const [a, b] = ids.map(id => race.Results.find(r => r.Driver.driverId === id));
        if (!a && !b) return;
        if (!a || !b) record.notShared++;
        else if (!isClassified(a) || !isClassified(b)) record.unclassified++;
        else {
            record.wins[Number(a.position) < Number(b.position) ? 0 : 1]++;
            record.counted++;
        }
    });
    return record;
}

// qualifying: one { round: position } object per driver.
export function qualifyingRecord([first, second]) {
    const record = { wins: [0, 0], counted: 0, notShared: 0 };

    new Set([...Object.keys(first), ...Object.keys(second)]).forEach(round => {
        if (!(round in first) || !(round in second)) record.notShared++;
        else {
            record.wins[first[round] < second[round] ? 0 : 1]++;
            record.counted++;
        }
    });
    return record;
}

// One entry per completed round with each driver's running points (sprints included),
// points scored that weekend, Grand Prix finish and qualifying position.
// `season` comes from buildSeason() and `races` are the results it was built from.
export function roundByRound(season, races, ids, qualifying) {
    const histories = ids.map(id => season.drivers.find(d => d.id === id)?.history);
    const byRound = new Map(races.map(race => [Number(race.round), race.Results]));

    return season.rounds.map(({ round, name }, index) => ({
        round,
        name,
        drivers: ids.map((id, side) => {
            const total = histories[side]?.[index] ?? 0;
            const before = index ? histories[side]?.[index - 1] ?? 0 : 0;
            return {
                total,
                gained: Math.round((total - before) * 100) / 100,
                finish: finishLabel(byRound.get(round)?.find(r => r.Driver.driverId === id)),
                qualified: qualifying?.[side]?.[round] ?? null,
            };
        }),
    }));
}
