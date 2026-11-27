import ProgressionChart from './ProgressionChart';
import TitleCalculator from './TitleCalculator';
import { EmptyPanel, ErrorPanel, SnapshotNotice } from '../components/DataStates';
import { getSchedule, getSeasonResults, getStandings } from '../lib/data';
import { buildSeason, compareEntries, outlook, remainingEvents } from '../lib/championship';
import { CURRENT_SEASON } from '../lib/season';

// Official totals include penalties, which cannot be derived from race results.
// They are only comparable once they cover the same rounds as the results.
async function loadSeason(year) {
    const [results, drivers, constructors] = await Promise.all([
        getSeasonResults(year),
        getStandings(year, 'drivers'),
        getStandings(year, 'constructors'),
    ]);
    if (results.source === 'unavailable') return { source: 'unavailable' };

    const season = buildSeason(results.data);
    const latestRound = season.rounds.at(-1)?.round;
    const official = (standings, getId) => (Number(standings.data.round) === latestRound
        ? new Map(standings.data.entries.map(item => [getId(item), Number(item.points)]))
        : new Map());

    return {
        source: results.source,
        season,
        official: {
            drivers: official(drivers, item => item.Driver.driverId),
            constructors: official(constructors, item => item.Constructor.constructorId),
        },
    };
}

const differs = (entries, official) =>
    entries.some(entry => official.has(entry.id) && official.get(entry.id) !== entry.points);

const forClient = ({ id, name, shortName, code, team, teamId, history }) =>
    ({ id, name, shortName, code, team, teamId, history });

export async function ProgressionSection({ year }) {
    const { source, season, official } = await loadSeason(year);

    if (source === 'unavailable') {
        return <ErrorPanel title="Chart unavailable" message={`The ${year} results could not be loaded.`} />;
    }
    if (season.rounds.length === 0) {
        return <EmptyPanel title="No races yet" message={`The ${year} chart starts after the first race.`} />;
    }

    const adjusted = differs(season.drivers, official.drivers) || differs(season.constructors, official.constructors);

    return (
        <>
            <SnapshotNotice source={source} round={season.rounds.at(-1).round} what="results" />
            <div className="px-3 md:px-12">
                <ProgressionChart
                    key={year}
                    rounds={season.rounds}
                    drivers={season.drivers.map(forClient)}
                    constructors={season.constructors.map(forClient)}
                />
                <p className="mt-3 text-xs text-gray-500">
                    Points are added up from Grand Prix and sprint results.
                    {adjusted && ' Some totals differ from the official standings because of penalties or other adjustments.'}
                </p>
            </div>
        </>
    );
}

const listNames = (names) =>
    new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' }).format(names);

function Verdict({ label, entries, limits }) {
    const [leader] = entries;
    const decided = limits[leader.id].status === 'champion';
    // With the title settled, the next fight is for second place.
    const place = decided ? 2 : 1;
    const contenders = entries.filter(e => limits[e.id].status !== 'champion' && limits[e.id].best <= place);

    return (
        <div className="rounded-lg border border-white/10 bg-[#111] p-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">{label}</div>
            <div className="mt-2 text-2xl font-black uppercase italic font-condensed">
                {decided
                    ? <>{leader.shortName} <span className="text-[#FFCC00]">is champion</span></>
                    : <>{contenders.length} <span className="text-[#FF1801]">still in the fight</span></>}
            </div>
            <p className="mt-2 text-sm text-gray-400">
                {decided
                    ? contenders.length > 1
                        ? `Second place is open between ${listNames(contenders.map(e => e.shortName))}.`
                        : 'Second place is settled too.'
                    : `${listNames(contenders.map(e => e.shortName))} can still take the title.`}
            </p>
        </div>
    );
}

export async function CalculatorSection() {
    const [{ source, season, official }, schedule] = await Promise.all([
        loadSeason(CURRENT_SEASON),
        getSchedule(CURRENT_SEASON),
    ]);

    if (source === 'unavailable' || schedule.data.length === 0) {
        return <ErrorPanel title="Calculator unavailable" />;
    }
    if (season.rounds.length === 0) {
        return <EmptyPanel title="Season not started" message="The calculator opens after the first race." />;
    }

    const withOfficialPoints = (entries, kind) => entries
        .map(({ history, ...entry }) => ({ ...entry, points: official[kind].get(entry.id) ?? entry.points }))
        .sort(compareEntries);
    const drivers = withOfficialPoints(season.drivers, 'drivers');
    const constructors = withOfficialPoints(season.constructors, 'constructors');
    const events = remainingEvents(schedule.data, season.completed);

    const lastRace = season.completed.race.at(-1);
    const lastOrder = (await getSeasonResults(CURRENT_SEASON)).data.races
        .find(race => Number(race.round) === lastRace)?.Results.map(r => r.Driver.driverId) || [];

    return (
        <>
            <SnapshotNotice
                source={schedule.source === 'snapshot' ? 'snapshot' : source}
                round={season.rounds.at(-1).round}
                what="results"
            />
            <div className="px-3 md:px-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <Verdict label="Drivers' title" entries={drivers} limits={outlook(drivers, events, 'drivers')} />
                    <Verdict label="Constructors' title" entries={constructors} limits={outlook(constructors, events, 'constructors')} />
                </div>
                {events.length > 0 ? (
                    <TitleCalculator drivers={drivers} constructors={constructors} events={events} lastOrder={lastOrder} />
                ) : (
                    <EmptyPanel title="Season complete" message="There are no races left to predict." />
                )}
            </div>
        </>
    );
}
