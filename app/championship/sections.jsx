import Link from 'next/link';
import ProgressionChart from './ProgressionChart';
import TitleCalculator from './TitleCalculator';
import { EmptyPanel, ErrorPanel, SnapshotNotice } from '../components/DataStates';
import { getSchedule, getSeasonResults, getStandings } from '../lib/data';
import { buildSeason, clinchRound, compareEntries, outlook, remainingEvents } from '../lib/championship';
import { CURRENT_SEASON } from '../lib/season';
import { getTeamColor } from '../utils/teamColors';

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

export function SectionTitle({ children, accent }) {
    return (
        <h2 className="text-2xl md:text-3xl font-black uppercase italic font-condensed">
            {children} <span className="text-[#FF1801]">{accent}</span>
        </h2>
    );
}

// The heading depends on whether the season is over, so it renders with the content.
function Titled({ title = `${CURRENT_SEASON} Title`, accent = 'Calculator', children }) {
    return (
        <>
            <div className="px-3 md:px-12 mb-4">
                <SectionTitle accent={accent}>{title}</SectionTitle>
            </div>
            {children}
        </>
    );
}

function ChampionPanel({ label, entries, sealed }) {
    const [champion, runnerUp] = entries;
    const wins = champion.countback[0] || 0;

    return (
        <div className="rounded-lg border border-[#F2C14E]/30 bg-gradient-to-br from-[#F2C14E]/10 to-[#111] p-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#F2C14E]">{label}</div>
            <div className="mt-2 text-3xl font-black uppercase italic font-condensed">{champion.name}</div>
            <p className="mt-2 text-sm text-gray-300">
                {champion.points} points and {wins} {wins === 1 ? 'win' : 'wins'}
                {runnerUp && `, ${Number((champion.points - runnerUp.points).toFixed(1))} clear of ${runnerUp.shortName}`}.
            </p>
            {sealed && <p className="mt-1 text-sm text-gray-500">Sealed at the {sealed.name}, round {sealed.round}.</p>}
        </div>
    );
}

function SeasonRecap({ season, schedule, drivers, constructors }) {
    const winners = drivers
        .filter(driver => driver.countback[0])
        .sort((a, b) => b.countback[0] - a.countback[0]);
    const most = winners[0]?.countback[0];

    return (
        <div className="px-3 md:px-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <ChampionPanel label="Drivers' champion" entries={drivers} sealed={clinchRound(season, schedule, 'drivers')} />
                <ChampionPanel label="Constructors' champion" entries={constructors} sealed={clinchRound(season, schedule, 'constructors')} />
            </div>

            <div className="rounded-lg border border-white/10 bg-[#111] p-5">
                <h3 className="text-xl font-black uppercase italic font-condensed">Grand Prix winners</h3>
                <ul className="mt-4 space-y-3">
                    {winners.map(driver => (
                        <li key={driver.id} className="flex items-center gap-3">
                            <span className="w-24 shrink-0 truncate font-condensed text-sm font-bold uppercase text-gray-300">{driver.shortName}</span>
                            <span className="h-2 flex-1">
                                <span className="block h-full rounded-[1px]" style={{ width: `${(driver.countback[0] / most) * 100}%`, background: getTeamColor(driver.team) }} />
                            </span>
                            <span className="w-6 text-right font-condensed text-sm font-bold tabular-nums">{driver.countback[0]}<span className="sr-only"> wins</span></span>
                        </li>
                    ))}
                </ul>
                <Link href="/standings" className="mt-5 inline-block text-xs font-bold uppercase tracking-[0.2em] text-white hover:text-[#FF1801]">Final standings →</Link>
            </div>
        </div>
    );
}

export async function CalculatorSection() {
    const [{ source, season, official }, schedule] = await Promise.all([
        loadSeason(CURRENT_SEASON),
        getSchedule(CURRENT_SEASON),
    ]);

    if (source === 'unavailable' || schedule.data.length === 0) {
        return <Titled><ErrorPanel title="Calculator unavailable" /></Titled>;
    }
    if (season.rounds.length === 0) {
        return <Titled><EmptyPanel title="Season not started" message="The calculator opens after the first race." /></Titled>;
    }

    const withOfficialPoints = (entries, kind) => entries
        .map(({ history, ...entry }) => ({ ...entry, points: official[kind].get(entry.id) ?? entry.points }))
        .sort(compareEntries);
    const drivers = withOfficialPoints(season.drivers, 'drivers');
    const constructors = withOfficialPoints(season.constructors, 'constructors');
    const events = remainingEvents(schedule.data, season.completed);

    const notice = (
        <SnapshotNotice
            source={schedule.source === 'snapshot' ? 'snapshot' : source}
            round={season.rounds.at(-1).round}
            what="results"
        />
    );

    if (events.length === 0) {
        return (
            <Titled title={`${CURRENT_SEASON} Season`} accent="Recap">
                {notice}
                <SeasonRecap season={season} schedule={schedule.data} drivers={drivers} constructors={constructors} />
            </Titled>
        );
    }

    const lastRace = season.completed.race.at(-1);
    const lastOrder = (await getSeasonResults(CURRENT_SEASON)).data.races
        .find(race => Number(race.round) === lastRace)?.Results.map(r => r.Driver.driverId) || [];

    return (
        <Titled>
            {notice}
            <div className="px-3 md:px-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <Verdict label="Drivers' title" entries={drivers} limits={outlook(drivers, events, 'drivers')} />
                    <Verdict label="Constructors' title" entries={constructors} limits={outlook(constructors, events, 'constructors')} />
                </div>
                <TitleCalculator drivers={drivers} constructors={constructors} events={events} lastOrder={lastOrder} />
            </div>
        </Titled>
    );
}
