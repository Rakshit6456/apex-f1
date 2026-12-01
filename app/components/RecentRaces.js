import Link from "next/link";
import { ArrowRight, Play } from 'lucide-react';
import SectionHeader from './SectionHeader';
import { CURRENT_SEASON } from '../lib/season';
import { replayIndex } from '../data/replayIndex';
import { isRetirement } from '../utils/race';
import { getPodiumColor } from '../utils/podiumColors';
import { getTeamColor } from '../utils/teamColors';

const driverName = (result) => `${result.Driver.givenName} ${result.Driver.familyName}`;

const summarize = (race, safetyCars) => {
    const fastest = race.Results.find(r => r.FastestLap?.rank === "1");
    return {
        round: race.round,
        raceName: race.raceName,
        circuitName: race.Circuit.circuitName,
        country: race.Circuit.Location.country,
        date: race.date,
        top3: race.Results.slice(0, 3).map(r => ({
            position: r.position,
            name: driverName(r),
            team: r.Constructor?.name || '',
            time: r.Time?.time || r.status || '',
        })),
        fastestLap: fastest ? { driver: driverName(fastest), time: fastest.FastestLap.Time?.time } : null,
        totalLaps: race.Results[0]?.laps,
        safetyCars: safetyCars[race.date],
        retirements: race.Results.filter(r => isRetirement(r.status)).length,
        hasReplay: replayIndex.some(r => r.season === String(CURRENT_SEASON) && r.round === race.round),
    };
};

const LABEL = 'text-xs font-semibold uppercase tracking-[0.15em] text-gray-500';

function Stat({ label, value }) {
    return (
        <div className="flex flex-col-reverse items-center gap-1 px-2 py-3 text-center">
            <dt className="text-xs font-medium text-gray-500">{label}</dt>
            <dd className="font-condensed text-2xl font-extrabold leading-none tabular-nums text-white">{value}</dd>
        </div>
    );
}

function RaceCard({ race, isLatest }) {
    const dateLabel = race.date
        ? new Date(race.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
        : '';

    return (
        <article className={`flex flex-col rounded-sm border border-t-2 bg-[#161616] transition-colors ${isLatest ? 'border-white/10 border-t-[#FF1801]' : 'border-white/10 hover:border-white/25'}`}>
            <header className="px-5 pt-5 pb-4 sm:px-6">
                <div className="flex items-center justify-between gap-3">
                    <span className={LABEL}>Round {race.round} · {race.country}</span>
                    {isLatest && <span className="rounded-sm bg-[#FF1801] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white">Latest</span>}
                </div>
                <h3 className="mt-3 font-condensed text-3xl font-extrabold uppercase italic leading-none text-white">{race.raceName}</h3>
                <p className="mt-2 text-sm text-gray-400">{race.circuitName}</p>
                <p className="mt-0.5 text-sm text-gray-500">{dateLabel}</p>
            </header>

            <ol className="divide-y divide-white/5 border-y border-white/10 bg-black/25">
                {race.top3.map((driver) => (
                    <li key={driver.position} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                        <span className="w-5 shrink-0 text-center font-condensed text-2xl font-extrabold italic tabular-nums" style={{ color: getPodiumColor(driver.position) }}>{driver.position}</span>
                        <span aria-hidden="true" className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: getTeamColor(driver.team) }} />
                        <div className="min-w-0 flex-1">
                            <div className="font-condensed text-lg font-bold uppercase leading-tight tracking-wide text-white">{driver.name}</div>
                            <div className="text-sm text-gray-500">{driver.team}</div>
                        </div>
                        <span className="shrink-0 font-condensed text-base font-semibold tabular-nums text-gray-300">{driver.time || "—"}</span>
                    </li>
                ))}
            </ol>

            <div className="flex flex-1 items-start justify-between gap-3 px-5 py-4 sm:px-6">
                <div>
                    {/* Purple marks the fastest lap on F1 timing screens. */}
                    <div className="text-xs font-semibold uppercase tracking-[0.15em] text-[#B97CFF]">Fastest lap</div>
                    <div className="mt-1 text-sm text-gray-300">{race.fastestLap?.driver || "—"}</div>
                </div>
                <div className="font-condensed text-xl font-bold tabular-nums text-white">{race.fastestLap?.time || "—"}</div>
            </div>

            <dl className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
                <Stat label="Laps" value={race.totalLaps || "—"} />
                <Stat label="Safety cars" value={race.safetyCars ?? "—"} />
                <Stat label="Retirements" value={race.retirements} />
            </dl>

            <div className="flex divide-x divide-white/10 border-t border-white/10">
                <Link
                    href={`/results?season=${CURRENT_SEASON}&round=${race.round}`}
                    aria-label={`Full results of the ${race.raceName}`}
                    className="group flex flex-1 items-center justify-between gap-2 px-5 py-4 text-sm font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-white/5 hover:text-[#FF1801] sm:px-6"
                >
                    Full results
                    <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                </Link>
                {race.hasReplay && (
                    <Link
                        href={`/replay?round=${race.round}`}
                        aria-label={`Replay of the ${race.raceName}`}
                        className="flex items-center gap-2 px-5 py-4 text-sm font-bold uppercase tracking-[0.15em] text-gray-300 transition-colors hover:bg-white/5 hover:text-[#FF1801]"
                    >
                        <Play size={14} aria-hidden="true" />
                        Replay
                    </Link>
                )}
            </div>
        </article>
    );
}

export default function RecentRaces({ races, safetyCars }) {
    const summaries = races.map(race => summarize(race, safetyCars));

    return (
        <section aria-labelledby="recent-races-title" className="border-t border-white/5 bg-[#0A0A0A] px-6 py-12 md:px-8 md:py-20">
            <div className="container mx-auto">
                <SectionHeader id="recent-races-title" eyebrow={`${CURRENT_SEASON} Season`} title="Recent" accent="Races">
                    <Link
                        href={`/results?season=${CURRENT_SEASON}`}
                        className="group inline-flex w-fit items-center gap-3 rounded-sm border border-white/15 px-5 py-3 text-sm font-bold uppercase tracking-[0.15em] text-white transition-colors hover:border-[#FF1801] hover:text-[#FF1801]"
                    >
                        All results
                        <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                    </Link>
                </SectionHeader>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
                    {summaries.map((race, index) => (
                        <RaceCard key={race.round} race={race} isLatest={index === 0} />
                    ))}
                </div>
            </div>
        </section>
    );
}
