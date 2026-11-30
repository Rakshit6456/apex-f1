import PairChart from './PairChart';
import { SnapshotNotice } from '../components/DataStates';
import RetryButton from '../components/RetryButton';
import { getSeasonResults } from '../lib/data';
import { buildSeason } from '../lib/championship';
import { qualifyingRecord, raceRecord, roundByRound } from '../lib/headToHead';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function Unavailable({ what }) {
    return (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#FF1801]/30 bg-[#FF1801]/5 px-4 py-4 text-sm text-gray-400">
            {what} could not be loaded.
            <RetryButton />
        </div>
    );
}

function RecordCard({ title, record, drivers, notes }) {
    const [a, b] = record.wins;
    const share = record.counted ? (a / record.counted) * 100 : 50;
    const tone = (mine, theirs) => (mine > theirs ? 'text-[#FFD700]' : 'text-gray-400');

    return (
        <div className="bg-[#1A1A1A] border border-white/10 p-4 md:p-5">
            <h2 className="font-mono text-[10px] tracking-[0.3em] uppercase text-gray-500 text-center">{title}</h2>
            {record.counted ? (
                <>
                    <div className="mt-2 flex items-end justify-between gap-3 font-condensed font-black uppercase">
                        <span className="flex-1 text-left text-sm text-gray-300">{drivers[0].shortName}</span>
                        <span className="text-4xl md:text-5xl leading-none tabular-nums whitespace-nowrap">
                            <span className={tone(a, b)}>{a}</span>
                            <span className="text-gray-600 px-2">–</span>
                            <span className={tone(b, a)}>{b}</span>
                        </span>
                        <span className="flex-1 text-right text-sm text-gray-300">{drivers[1].shortName}</span>
                    </div>
                    <div aria-hidden="true" className="mt-3 flex h-1.5 gap-0.5">
                        <div className={`rounded-l-full ${a > b ? 'bg-[#FFD700]' : 'bg-white/20'}`} style={{ width: `${share}%` }} />
                        <div className={`flex-1 rounded-r-full ${b > a ? 'bg-[#FFD700]' : 'bg-white/20'}`} />
                    </div>
                </>
            ) : (
                <p className="mt-3 text-center text-sm text-gray-500">No race weekends where the two can be compared.</p>
            )}
            <p className="mt-3 text-center text-[11px] text-gray-500">{notes.filter(Boolean).join(' ')}</p>
        </div>
    );
}

// The season's results are shared by both sections below and fetched only once.
async function loadSeason(season) {
    const result = await getSeasonResults(season);
    return result.source === 'unavailable' ? null : { ...result, built: buildSeason(result.data) };
}

export async function Records({ season, drivers, qualifying }) {
    const loaded = await loadSeason(season);
    const names = drivers.map(d => ({ shortName: d.familyName }));
    const ids = drivers.map(d => d.driverId);
    const quali = qualifying ? qualifyingRecord(qualifying) : null;
    const race = loaded ? raceRecord(loaded.data.races, ids) : null;

    return (
        <>
            {loaded && <SnapshotNotice source={loaded.source} what="results" />}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[2px] mb-[2px]">
                {quali ? (
                    <RecordCard
                        title="Qualified ahead"
                        record={quali}
                        drivers={names}
                        notes={[
                            `Grand Prix qualifying, ${plural(quali.counted, 'session')}.`,
                            quali.notShared > 0 && `${quali.notShared} left out: only one has a result.`,
                        ]}
                    />
                ) : <Unavailable what="The qualifying record" />}
                {race ? (
                    <RecordCard
                        title="Finished ahead"
                        record={race}
                        drivers={names}
                        notes={[
                            `Grands Prix with both classified: ${race.counted}.`,
                            race.unclassified > 0 && `${race.unclassified} left out: one or both not classified.`,
                            race.notShared > 0 && `${race.notShared} left out: only one entered.`,
                        ]}
                    />
                ) : <Unavailable what="The race finish record" />}
            </div>
        </>
    );
}

export async function PointsByRound({ season, drivers, qualifying, officialPoints }) {
    const loaded = await loadSeason(season);
    if (!loaded) return <div className="mt-6"><Unavailable what="The round-by-round chart" /></div>;

    const ids = drivers.map(d => d.driverId);
    const rounds = roundByRound(loaded.built, loaded.data.races, ids, qualifying);
    if (rounds.length === 0) return null;

    const series = drivers.map(d => ({
        id: d.driverId,
        name: d.familyName,
        code: d.code || d.familyName.slice(0, 3).toUpperCase(),
    }));
    // Penalties and other adjustments are not part of race results.
    const adjusted = officialPoints.some((points, side) =>
        points !== undefined && Number(points) !== rounds.at(-1).drivers[side].total);

    return (
        <div className="mt-6 bg-[#111] border border-white/10 p-3 md:p-5">
            <h2 className="font-mono text-[10px] tracking-[0.3em] uppercase text-gray-500 mb-3">Points round by round</h2>
            <PairChart key={ids.join('-')} rounds={rounds} drivers={series} />
            <p className="mt-3 text-[11px] text-gray-500">
                Totals include sprint points. Hover or tap a round to see points scored, Grand Prix finish and qualifying position (Q).
                {adjusted && ' Some totals differ from the official standings because of penalties or other adjustments.'}
            </p>
        </div>
    );
}
