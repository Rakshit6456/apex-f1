import Link from 'next/link';
import { Play } from 'lucide-react';
import { ErrorPanel, EmptyPanel, SnapshotNotice } from '../components/DataStates';
import { replayIndex } from '../data/replayIndex';
import { getRaceResults } from '../lib/data';
import { getCountryFlag } from '../utils/flags';
import { getTeamColor } from '../utils/teamColors';
import { hasRaceFinished, isRetirement } from '../utils/race';

export default async function RaceReport({ season, race }) {
    const { data: raceData, source } = await getRaceResults(season, race.round);

    if (!raceData?.Results?.length) {
        if (!hasRaceFinished(race)) {
            return <EmptyPanel title="Race yet to begin" message="Check back after the race weekend for full results." />;
        }
        if (source === 'unavailable') {
            return <ErrorPanel title="Results unavailable" />;
        }
        return <EmptyPanel title="Results not published yet" message="The data service has not released this classification. Please check back shortly." />;
    }

    const [winner, p2, p3] = raceData.Results;
    const fastestLapResult = raceData.Results.find(r => r.FastestLap?.rank === "1");
    const retirements = raceData.Results.filter(r => isRetirement(r.status));
    const hasReplay = replayIndex.some(r => r.season === String(season) && r.round === race.round);

    return (
        <>
            <SnapshotNotice source={source} what="results" />

                    {/* RACE HEADER */}
                    <section className="race-header-banner fade-up">
                        <div className="race-info-left">
                            <div className="race-flag-big">{getCountryFlag(raceData.Circuit.Location.country)}</div>
                            <div className="race-title-big">{raceData.raceName}</div>
                            <div className="race-location-big">
                                {raceData.Circuit.Location.locality}, {raceData.Circuit.Location.country} · Round {raceData.round}
                            </div>
                            <div className="race-date-big">
                                {new Date(raceData.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase()}
                            </div>
                            <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--mid)', letterSpacing: '2px', marginTop: '8px' }}>
                                {raceData.Circuit.circuitName.toUpperCase()}
                            </div>
                        </div>

                        {/* PODIUM VISUAL */}
                        <div className="podium-visual">
                            {p2 && (
                                <div className="podium-block p2">
                                    <div className="podium-driver-abbr" style={{ color: '#C0C0C0' }}>{p2.Driver?.code || p2.Driver?.familyName?.substring(0, 3).toUpperCase() || '—'}</div>
                                    <div className="podium-bar">
                                        <div className="podium-pos">2</div>
                                        <div className="podium-time">{p2.Time?.time || p2.status}</div>
                                    </div>
                                </div>
                            )}
                            {winner && (
                                <div className="podium-block p1">
                                    <div className="podium-driver-abbr" style={{ color: 'var(--yellow)' }}>{winner.Driver?.code || winner.Driver?.familyName?.substring(0, 3).toUpperCase() || '—'}</div>
                                    <div className="podium-bar">
                                        <div className="podium-pos">1</div>
                                        <div className="podium-time">{winner.Time?.time || winner.status}</div>
                                    </div>
                                </div>
                            )}
                            {p3 && (
                                <div className="podium-block p3">
                                    <div className="podium-driver-abbr" style={{ color: '#CD7F32' }}>{p3.Driver?.code || p3.Driver?.familyName?.substring(0, 3).toUpperCase() || '—'}</div>
                                    <div className="podium-bar">
                                        <div className="podium-pos">3</div>
                                        <div className="podium-time">{p3.Time?.time || p3.status}</div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* RACE STATS */}
                        <div className="race-stats-grid">
                            <div className="race-stat-box">
                                <div className="race-stat-label">WINNER</div>
                                <div className="race-stat-value" style={{ color: 'var(--yellow)' }}>{winner?.Driver?.familyName?.toUpperCase() || '—'}</div>
                                <div className="race-stat-sub">{winner?.Constructor?.name || '—'}</div>
                            </div>
                            <div className="race-stat-box">
                                <div className="race-stat-label">FASTEST LAP</div>
                                <div className="race-stat-value" style={{ color: 'var(--purple)' }}>{fastestLapResult?.Driver?.familyName?.toUpperCase() || '—'}</div>
                                <div className="race-stat-sub">{fastestLapResult?.FastestLap?.Time?.time || '—'} · Lap {fastestLapResult?.FastestLap?.lap || '—'}</div>
                            </div>
                            <div className="race-stat-box">
                                <div className="race-stat-label">LAPS</div>
                                <div className="race-stat-value">{winner?.laps}</div>
                                <div className="race-stat-sub">Completed</div>
                            </div>
                            <div className="race-stat-box">
                                <div className="race-stat-label">RETIREMENTS</div>
                                <div className="race-stat-value" style={{ color: 'var(--red)' }}>{retirements.length}</div>
                                <div className="race-stat-sub">See below</div>
                            </div>
                        </div>
                    </section>

                    {/* RACE CLASSIFICATION */}
                    <section className="results-section">
                        <div className="section-header">
                            <h2 className="section-title">RACE <span>CLASSIFICATION</span></h2>
                            {hasReplay && (
                                <Link
                                    href={`/replay?round=${race.round}`}
                                    className="inline-flex items-center gap-2 bg-[#B90E0A] hover:bg-[#FF1801] px-5 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.2em] font-condensed"
                                >
                                    <Play size={14} />Watch replay
                                </Link>
                            )}

                        </div>

                        <div className="results-table-wrap">
                        <table className="results-table fade-up">
                            <thead>
                                <tr>
                                    <th>POS</th>
                                    <th className="col-extra">NO</th>
                                    <th>DRIVER</th>
                                    <th>TIME/RETIRED</th>
                                    <th>PTS</th>
                                    <th className="col-extra">LAPS</th>
                                    <th className="col-extra">GRID</th>
                                    <th className="col-extra">FASTEST LAP</th>
                                </tr>
                            </thead>
                            <tbody>
                                {raceData.Results.map((result) => (
                                    <tr key={result.number} className={`${parseInt(result.position) <= 3 ? 'podium-row' : ''} ${result.FastestLap?.rank === "1" ? 'fastest-lap' : ''}`}>
                                        <td>
                                            <div className={`r-pos ${parseInt(result.position) <= 3 ? 'p' + result.position : (parseInt(result.position) <= 10 ? 'top' : '')}`}>
                                                {result.positionText || result.position}
                                            </div>
                                        </td>
                                        <td className="col-extra">
                                            <div className="r-num-badge" style={{ background: `${getTeamColor(result.Constructor?.name)}26`, color: getTeamColor(result.Constructor?.name) }}>
                                                {result.number}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="r-driver">
                                                <div className="r-driver-info">
                                                    <div className="r-driver-name">{result.Driver?.givenName} {result.Driver?.familyName}</div>
                                                    <div className="r-driver-team" style={{ color: getTeamColor(result.Constructor?.name) }}>{result.Constructor?.name}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className={`r-time ${result.position === "1" ? 'winner' : (result.status === 'Finished' ? 'gap' : '')}`}>
                                                {result.Time?.time || result.status}
                                            </div>
                                        </td>
                                        <td><div className="r-pts">{result.points}</div></td>
                                        <td className="col-extra"><div style={{ fontFamily: 'var(--mono)', fontSize: '14px' }}>{result.laps}</div></td>
                                        <td className="col-extra">
                                            <div style={{ fontFamily: 'var(--mono)', fontSize: '14px', color: 'var(--grey)' }}>
                                                {result.grid === "0" ? 'PIT' : result.grid}
                                                {parseInt(result.grid) > 0 && parseInt(result.grid) > parseInt(result.position) && <span className="r-change">↑{parseInt(result.grid) - parseInt(result.position)}</span>}
                                                {parseInt(result.grid) > 0 && parseInt(result.grid) < parseInt(result.position) && <span className="r-change down">↓{parseInt(result.position) - parseInt(result.grid)}</span>}
                                                {parseInt(result.grid) === parseInt(result.position) && <span className="r-change same">—</span>}
                                            </div>
                                        </td>
                                        <td className="col-extra">
                                            {result.FastestLap?.rank === "1" ? (
                                                <div className="fl-badge">
                                                    <div className="fl-dot"></div>
                                                    {result.FastestLap.Time?.time}
                                                </div>
                                            ) : (
                                                <div style={{ fontFamily: 'var(--mono)', fontSize: '13px' }}>{result.FastestLap?.Time?.time || '—'}</div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        </div>

                        {/* ADDITIONAL STATS */}
                        <div className="stats-grid fade-up">
                            <div className="stat-card">
                                <div className="stat-card-label">Race Statistics</div>
                                <div className="stat-item">
                                    <div className="stat-item-label">Total Race Time</div>
                                    <div className="stat-item-value">{winner?.Time?.time || '—'}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-item-label">Fastest Lap</div>
                                    <div className="stat-item-value" style={{ color: 'var(--purple)' }}>{fastestLapResult?.FastestLap?.Time?.time || '—'}</div>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-card-label">Circuit Info</div>
                                <div className="stat-item">
                                    <div className="stat-item-label">Circuit</div>
                                    <div className="stat-item-value">{raceData.Circuit.circuitName}</div>
                                </div>
                                <div className="stat-item">
                                    <div className="stat-item-label">Location</div>
                                    <div className="stat-item-value">{raceData.Circuit.Location.locality}, {raceData.Circuit.Location.country}</div>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-card-label">Retirements ({retirements.length})</div>
                                <div className="retirement-list">
                                    {retirements.length > 0 ? retirements.map((r, i) => (
                                        <div key={i} className="retirement-item">
                                            <div className="retirement-driver">{r.Driver.familyName}</div>
                                            <div className="retirement-reason">{r.status}</div>
                                        </div>
                                    )) : (
                                        <div className="stat-item-value italic">No retirements</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
        </>
    );
}
