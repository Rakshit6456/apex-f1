import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import SectionHeader from './SectionHeader';
import { DriverAvatar, ConstructorLogo } from '../standings/StandingsImages';
import { CURRENT_SEASON } from '../lib/season';
import { getConstructorLogo } from '../utils/constructorLogos';
import { getPodiumColor } from '../utils/podiumColors';
import { getTeamColor } from '../utils/teamColors';

// Half points are possible, so trim floating point noise.
const gapBetween = (leader, points) => Number((Number(leader) - Number(points)).toFixed(1));

function StandingsCard({ title, round, rows, href, action }) {
    return (
        <article className="flex flex-col rounded-sm border border-white/10 bg-[#161616]">
            <header className="flex items-baseline justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
                <h3 className="font-condensed text-2xl font-extrabold uppercase italic text-white">{title}</h3>
                {round && <span className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-500">After round {round}</span>}
            </header>

            <ol className="flex-1 divide-y divide-white/5">
                {rows.map((row, index) => {
                    const color = getPodiumColor(row.position);
                    const gap = gapBetween(rows[0].points, row.points);

                    return (
                        <li key={row.id} className={`flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 ${index === 0 ? 'bg-gradient-to-r from-[#F2C14E]/10 to-transparent' : ''}`}>
                            <span className="w-6 shrink-0 text-center font-condensed text-3xl font-extrabold italic tabular-nums text-gray-500" style={{ color }}>{row.position}</span>
                            <span aria-hidden="true" className="h-10 w-[3px] shrink-0 rounded-full" style={{ background: row.teamColor }} />
                            {row.image}
                            <div className="min-w-0 flex-1">
                                <div className="font-condensed text-lg font-bold uppercase leading-tight tracking-wide text-white sm:text-xl">{row.name}</div>
                                <div className="mt-0.5 text-sm text-gray-400">{row.detail}</div>
                            </div>
                            <div className="shrink-0 text-right">
                                <div className="font-condensed text-2xl font-extrabold leading-none tabular-nums text-white sm:text-3xl" style={{ color }}>
                                    {row.points}
                                    <span className="sr-only"> points</span>
                                </div>
                                <div className="mt-1 text-xs font-medium tabular-nums text-gray-500">{index === 0 ? 'Leader' : gap ? `−${gap}` : 'Level'}</div>
                            </div>
                        </li>
                    );
                })}
            </ol>

            <Link href={href} className="group flex items-center justify-between border-t border-white/10 px-4 py-4 text-sm font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-white/5 hover:text-[#FF1801] sm:px-6">
                {action}
                <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
            </Link>
        </article>
    );
}

export default function Standings({ drivers, constructors, photos }) {
    const driverRows = drivers.entries.map((item, index) => {
        const team = item.Constructors?.at(-1)?.name;
        return {
            id: item.Driver.driverId,
            position: item.position || String(index + 1),
            name: `${item.Driver.givenName} ${item.Driver.familyName}`,
            detail: team,
            teamColor: getTeamColor(team),
            points: item.points,
            image: (
                <DriverAvatar
                    headshotUrl={photos[item.Driver.driverId]}
                    badge={item.Driver.permanentNumber || item.Driver.code}
                />
            ),
        };
    });

    const constructorRows = constructors.entries.map((item, index) => {
        const { name, constructorId } = item.Constructor;
        return {
            id: constructorId,
            position: item.position || String(index + 1),
            name,
            detail: `${item.wins} ${item.wins === '1' ? 'win' : 'wins'}`,
            teamColor: getTeamColor(name),
            points: item.points,
            image: <ConstructorLogo teamName={name} logo={getConstructorLogo(name)} />,
        };
    });

    return (
        <section aria-labelledby="standings-title" className="border-t border-white/5 bg-[#0F0F0F] px-6 py-12 md:px-8 md:py-20">
            <div className="container mx-auto">
                <SectionHeader id="standings-title" eyebrow={`${CURRENT_SEASON} World Championship`} title="Standings" accent="Snapshot">
                    <p className="max-w-md text-base leading-relaxed text-gray-400">
                        The top five in both championships, with each gap to the leader.
                    </p>
                </SectionHeader>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
                    <StandingsCard title="Drivers" round={drivers.round} rows={driverRows} href="/standings" action="Full driver standings" />
                    <StandingsCard title="Constructors" round={constructors.round} rows={constructorRows} href="/standings?view=constructors" action="Full constructor standings" />
                </div>
            </div>
        </section>
    );
}
