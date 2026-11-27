import { DriverAvatar, ConstructorLogo } from './StandingsImages';
import { ErrorPanel, SnapshotNotice } from '../components/DataStates';
import { getStandingsWithPodiums } from '../lib/data';
import { getDriverHeadshots } from '../lib/openf1';
import { getNationalityCode } from '../utils/flags';
import { getConstructorLogo } from '../utils/constructorLogos';
import { getDriverPhotoOverride } from '../utils/driverPhotos';
import { getTeamColor } from '../utils/teamColors';

const HEAD = 'py-4 md:py-5 text-xs text-gray-400 font-bold uppercase tracking-[0.2em] font-condensed';

export default async function StandingsTable({ season, view }) {
    const isDriverView = view === 'drivers';
    const [{ data, source }, headshots] = await Promise.all([
        getStandingsWithPodiums(season, view),
        isDriverView ? getDriverHeadshots() : {},
    ]);

    if (data.entries.length === 0) {
        return <ErrorPanel title="Standings unavailable" message={`The ${season} standings could not be loaded.`} />;
    }

    return (
        <>
            <SnapshotNotice source={source} round={data.round} what="standings" />
            <div className="mx-3 md:mx-12 bg-white/[0.02] border border-white/5 rounded-xl overflow-hidden">
                {/* Narrow screens keep position, name and points; other columns fold away. */}
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-white/10 bg-black/30">
                            <th className={`${HEAD} px-3 md:px-6`}>POS</th>
                            <th className={`${HEAD} pr-2 md:pr-6`}>{isDriverView ? 'DRIVER' : 'CONSTRUCTOR'}</th>
                            {isDriverView && <th className={`${HEAD} pr-6 hidden xl:table-cell`}>NATIONALITY</th>}
                            {isDriverView && <th className={`${HEAD} pr-6 hidden md:table-cell`}>TEAM</th>}
                            <th className={`${HEAD} px-3 md:px-6 text-right`}>PTS</th>
                            <th className={`${HEAD} px-6 text-center hidden md:table-cell`}>PODIUMS</th>
                            <th className={`${HEAD} px-6 text-center hidden md:table-cell`}>WINS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.entries.map((item, index) => {
                            const teamName = isDriverView ? item.Constructors?.at(-1)?.name : item.Constructor.name;
                            const teamColor = getTeamColor(teamName);
                            // Some unranked entries lack the "position" field entirely.
                            const position = item.position || String(index + 1);
                            const summary = `${item.wins} ${item.wins === '1' ? 'win' : 'wins'} · ${item.podiums ?? '—'} podiums`;

                            return (
                                <tr
                                    key={isDriverView ? item.Driver.driverId : item.Constructor.constructorId}
                                    className={`hover:bg-white/5 transition-colors ${Number(position) <= 3 ? 'bg-white/[0.02] border-l-2 border-l-[#FF1801]' : 'border-b border-white/5'}`}
                                >
                                    <td className="py-3 md:py-4 px-3 md:px-6 w-px">
                                        <div className="text-2xl md:text-3xl font-extrabold italic tracking-tighter font-condensed tabular-nums text-white/50">{position}</div>
                                    </td>
                                    <td className="py-3 md:py-4 pr-2 md:pr-6">
                                        <div className="flex items-center gap-3 md:gap-4">
                                            {isDriverView ? (
                                                <DriverAvatar
                                                    driver={item.Driver}
                                                    headshotUrl={getDriverPhotoOverride(item.Driver.code) || headshots[item.Driver.code]}
                                                />
                                            ) : (
                                                <ConstructorLogo teamName={teamName} logo={getConstructorLogo(teamName)} />
                                            )}
                                            <div className="flex flex-col min-w-0">
                                                <div className="text-base md:text-lg font-bold font-condensed uppercase tracking-wide leading-tight">
                                                    {isDriverView ? `${item.Driver.givenName} ${item.Driver.familyName}` : teamName}
                                                </div>
                                                {isDriverView ? (
                                                    <div className="md:hidden text-[10px] uppercase tracking-widest mt-0.5" style={{ color: teamColor }}>{teamName || 'Unknown'}</div>
                                                ) : (
                                                    <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">{item.Constructor.nationality}</div>
                                                )}
                                                <div className="md:hidden text-[10px] text-gray-500 uppercase tracking-wider mt-0.5">{summary}</div>
                                            </div>
                                        </div>
                                    </td>
                                    {isDriverView && (
                                        <td className="py-4 pr-6 hidden xl:table-cell">
                                            <span className="text-sm font-bold font-condensed tracking-widest text-gray-400">{getNationalityCode(item.Driver.nationality)}</span>
                                        </td>
                                    )}
                                    {isDriverView && (
                                        <td className="py-4 pr-6 hidden md:table-cell">
                                            <div className="text-xs uppercase tracking-widest" style={{ color: teamColor }}>{teamName || 'Unknown'}</div>
                                        </td>
                                    )}
                                    <td className="py-3 md:py-4 px-3 md:px-6 text-right w-px">
                                        <div className="flex flex-col items-end">
                                            <span className="text-xl md:text-2xl font-bold text-[#FFCC00] leading-none tabular-nums tracking-tighter font-condensed">{item.points}</span>
                                            <span className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">PTS</span>
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-center hidden md:table-cell">
                                        <div className="text-xl text-white/40 font-bold font-condensed tabular-nums">{item.podiums ?? '—'}</div>
                                    </td>
                                    <td className="py-4 px-6 text-center hidden md:table-cell">
                                        <div className="text-xl text-white/40 font-bold font-condensed tabular-nums">{item.wins}</div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </>
    );
}
