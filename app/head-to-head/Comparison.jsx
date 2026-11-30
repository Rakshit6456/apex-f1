import { Suspense } from 'react';
import DriverPicker from './DriverPicker';
import { Records, PointsByRound } from './SeasonRecords';
import { ErrorPanel, Spinner } from '../components/DataStates';
import { getDriverStats } from '../lib/data';

const getWinner = (val1, val2, lowIsBetter = false) => {
    const v1 = parseFloat(val1);
    const v2 = parseFloat(val2);
    if (Number.isNaN(v1) || Number.isNaN(v2) || v1 === v2) return '';
    return (v1 < v2) === lowIsBetter ? 'v1' : 'v2';
};

const STATS = [
    { label: 'RACE WINS', key: 'wins' },
    { label: 'PODIUMS', key: 'podiums' },
    { label: 'POLE POSITIONS', key: 'poles' },
    { label: 'FASTEST LAPS', key: 'fastestLaps' },
    { label: 'POS', key: 'position', lowIsBetter: true },
];

export default async function Comparison({ season, drivers, selected }) {
    const results = await Promise.all(
        selected.map(driver => (driver ? getDriverStats(season, driver.driverId) : null))
    );
    const [stats1, stats2] = results.map(result => result?.data);
    const failed = results.some(result => result?.source === 'unavailable');
    const both = selected[0] && selected[1];
    const qualifying = stats1 && stats2 ? [stats1.qualifying, stats2.qualifying] : null;
    const pointsWinner = getWinner(stats1?.points, stats2?.points);
    const pointGap = stats1 && stats2 ? Math.abs(Number(stats1.points) - Number(stats2.points)) : '—';

    return (
        <>
            <DriverPicker season={season} drivers={drivers} selected={selected} details={[stats1, stats2]} />

            {failed && <ErrorPanel title="Driver figures unavailable" message="Some statistics could not be loaded. Missing values are shown as a dash." />}

            {both ? (
                <section className="comparison-section">
                    <div className="comparison-header fade-up">
                        <DriverSide driver={selected[0]} stats={stats1} winning={pointsWinner === 'v1'} />
                        <div className="vs-center">
                            <div className="vs-text">VS</div>
                            <div className="gap-badge">
                                <div className="gap-num text-[#FF1801]">{pointGap}</div>
                                <div className="gap-label">PT GAP</div>
                            </div>
                        </div>
                        <DriverSide driver={selected[1]} stats={stats2} winning={pointsWinner === 'v2'} right />
                    </div>

                    <Suspense fallback={<Spinner label="Loading season records" />}>
                        <Records season={season} drivers={selected} qualifying={qualifying} />
                    </Suspense>

                    <div className="stats-comparison fade-up">
                        {STATS.map(stat => (
                            <StatRow
                                key={stat.key}
                                label={stat.label}
                                val1={stats1?.[stat.key]}
                                val2={stats2?.[stat.key]}
                                winner={getWinner(stats1?.[stat.key], stats2?.[stat.key], stat.lowIsBetter)}
                                bars={!stat.lowIsBetter}
                            />
                        ))}
                    </div>

                    <Suspense fallback={<Spinner label="Loading points chart" />}>
                        <PointsByRound
                            season={season}
                            drivers={selected}
                            qualifying={qualifying}
                            officialPoints={[stats1?.points, stats2?.points]}
                        />
                    </Suspense>
                </section>
            ) : (
                <p className="text-center text-sm text-gray-500 px-6 py-16">Choose two drivers to compare their season.</p>
            )}
        </>
    );
}

function DriverSide({ driver, stats, winning, right }) {
    return (
        <div className={`driver-header-side ${right ? 'right' : ''}`}>
            <div className="ghost-num text-[#FF1801]" aria-hidden="true">{stats?.number}</div>
            <div className="driver-firstname">{driver.givenName}</div>
            <div className="driver-lastname text-[#FF1801]">{driver.familyName}</div>
            <div className="driver-team-tag text-[#FF1801]">{stats ? `${stats.team} · #${stats.number}` : '—'}</div>
            <div className={`driver-pts ${winning ? 'text-[#FFD700]' : 'text-white'}`}>{stats?.points ?? '—'}</div>
            <div className="driver-pts-label">CHAMPIONSHIP POINTS</div>
        </div>
    );
}

function StatRow({ label, val1, val2, winner, bars }) {
    const v1 = parseFloat(val1 || 0);
    const v2 = parseFloat(val2 || 0);
    const total = v1 + v2 || 1;

    return (
        <div className="flex flex-col border-b border-white/5 last:border-0 group">
            <div className="stat-row border-none">
                <div className={`stat-val ${winner === 'v1' ? 'winner' : 'loser'}`}>{val1 ?? '—'}</div>
                <div className="stat-label-cell">
                    <div className="stat-label uppercase font-mono text-[9px] tracking-widest text-gray-500 group-hover:text-[#FF1801] transition-colors">{label}</div>
                </div>
                <div className={`stat-val right ${winner === 'v2' ? 'winner' : 'loser'}`}>{val2 ?? '—'}</div>
            </div>

            {bars && (
                <div aria-hidden="true" className="flex h-1 px-4 md:px-36 mb-6 gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                    <div className="flex-1 flex justify-end">
                        <div className={`h-full rounded-l-full ${winner === 'v1' ? 'bg-[#FFD700]' : 'bg-white/10'}`} style={{ width: `${(v1 / total) * 100}%`, minWidth: '4px' }} />
                    </div>
                    <div className="w-[1px] bg-white/20 h-full" />
                    <div className="flex-1 flex justify-start">
                        <div className={`h-full rounded-r-full ${winner === 'v2' ? 'bg-[#FFD700]' : 'bg-white/10'}`} style={{ width: `${(v2 / total) * 100}%`, minWidth: '4px' }} />
                    </div>
                </div>
            )}
        </div>
    );
}
