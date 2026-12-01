import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import SectionHeader from './SectionHeader';
import { getStandings } from '../lib/data';
import { CURRENT_SEASON, FIRST_SEASON, SEASONS } from '../lib/season';
import { TYRES } from '../lib/replay';
import { replayIndex } from '../data/replayIndex';
import { getPodiumColor } from '../utils/podiumColors';

const MORE = [
    {
        href: '/results',
        title: 'Race Results',
        description: `Full classifications from ${FIRST_SEASON} onwards, with fastest laps and retirements.`,
    },
    {
        href: '/head-to-head',
        title: 'Head-to-Head',
        description: 'Two drivers, one season: qualifying and race records, points by round, wins and poles.',
    },
    {
        href: '/calendar',
        title: 'Race Calendar',
        description: `Every ${CURRENT_SEASON} round, with a countdown, session times in your time zone and circuit history.`,
    },
    {
        href: '/news',
        title: 'Latest News',
        description: 'Formula 1 headlines from BBC Sport, refreshed every 30 minutes.',
    },
];

const LABEL = 'text-xs font-semibold uppercase tracking-[0.15em] text-gray-500';

function PreviewTitle({ children, detail }) {
    return (
        <div className="flex items-baseline justify-between gap-3 mb-4">
            <span className={LABEL}>{children}</span>
            {detail && <span className={`${LABEL} truncate`}>{detail}</span>}
        </div>
    );
}

// Tyre strategy of the first five finishers in the newest replay.
async function ReplayPreview() {
    const latest = replayIndex.filter(race => race.season === String(CURRENT_SEASON)).at(-1);
    if (!latest) return null;

    const replay = (await import(`../data/replays/${latest.season}-${latest.round}.json`)).default;
    const drivers = [...replay.drivers].sort((a, b) => a.finish - b.finish).slice(0, 5);

    return (
        <>
            <PreviewTitle detail={latest.raceName.replace('Grand Prix', 'GP')}>Tyre strategy</PreviewTitle>
            <ul className="space-y-2.5">
                {drivers.map(driver => (
                    <li key={driver.id} className="flex items-center gap-3">
                        <span className="w-8 font-condensed text-sm font-bold text-gray-300">{driver.code}</span>
                        <span className="flex flex-1 gap-0.5 h-2">
                            {driver.stints?.map(stint => (
                                <span
                                    key={stint.from}
                                    className="rounded-[1px]"
                                    style={{ flexGrow: stint.to - stint.from + 1, flexBasis: 0, background: TYRES[stint.tyre].color }}
                                />
                            ))}
                        </span>
                    </li>
                ))}
            </ul>
        </>
    );
}

// Points of the leading five drivers, drawn against the leader.
async function TitlePreview() {
    const { data } = await getStandings(CURRENT_SEASON, 'drivers');
    const drivers = data.entries.slice(0, 5);
    if (drivers.length === 0) return null;
    const most = Number(drivers[0].points) || 1;

    return (
        <>
            <PreviewTitle detail={data.round ? `After round ${data.round}` : null}>Drivers’ title</PreviewTitle>
            <ul className="space-y-2.5">
                {drivers.map((item, index) => {
                    const color = getPodiumColor(index + 1);
                    return (
                        <li key={item.Driver.driverId} className="flex items-center gap-3">
                            <span className="w-8 font-condensed text-sm font-bold text-gray-300">{item.Driver.code}</span>
                            <span className="flex-1 h-2">
                                <span className="block h-full rounded-[1px] bg-white/25" style={{ width: `${(Number(item.points) / most) * 100}%`, background: color }} />
                            </span>
                            <span className="w-8 text-right font-condensed text-sm font-bold tabular-nums text-white" style={{ color }}>{item.points}</span>
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

function ArchivePreview() {
    return (
        <>
            <PreviewTitle detail={`${SEASONS.length} seasons`}>Pick a season</PreviewTitle>
            <ul className="relative z-10 grid grid-cols-6 gap-1">
                {[...SEASONS].reverse().map(year => (
                    <li key={year}>
                        <Link
                            href={year === CURRENT_SEASON ? '/standings' : `/standings?season=${year}`}
                            prefetch={false}
                            aria-label={`${year} standings`}
                            className={`block rounded-sm border py-1.5 text-center font-condensed text-sm font-bold tabular-nums transition-colors ${year === CURRENT_SEASON ? 'border-[#FF1801] bg-[#FF1801] text-white' : 'border-white/10 text-gray-400 hover:border-white/40 hover:text-white'}`}
                        >
                            {year}
                        </Link>
                    </li>
                ))}
            </ul>
        </>
    );
}

// With `wholeCard`, the link at the bottom stretches over the entire card.
function Feature({ title, description, href, action, wholeCard = true, children }) {
    return (
        <article className="group relative flex flex-col rounded-sm border border-white/10 bg-[#111] transition-colors hover:border-white/25">
            <div className="h-60 border-b border-white/5 bg-black/30 p-5 md:p-6">{children}</div>
            <div className="flex flex-1 flex-col p-5 md:p-6">
                <div className="flex items-center gap-3">
                    <h3 className="font-condensed text-2xl font-extrabold uppercase italic text-white">{title}</h3>
                    <span className="rounded-sm border border-[#FF1801]/50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#FF1801]">New</span>
                </div>
                <p className="mt-2 mb-5 text-sm leading-relaxed text-gray-400">{description}</p>
                <Link
                    href={href}
                    className={`mt-auto inline-flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-white transition-colors hover:text-[#FF1801] ${wholeCard ? 'after:absolute after:inset-0 group-hover:text-[#FF1801]' : ''}`}
                >
                    {action}
                    <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                </Link>
            </div>
        </article>
    );
}

export default function Features() {
    return (
        <section aria-labelledby="features-title" className="border-t border-white/5 bg-[#0A0A0A] px-6 py-12 md:px-8 md:py-20">
            <div className="container mx-auto">
                <SectionHeader id="features-title" eyebrow="Inside Apex" title="New on the" accent="Pit Wall">
                    <p className="max-w-md text-base leading-relaxed text-gray-400">
                        Replay a Grand Prix lap by lap, work out who can still take the title, and look back at every championship since {FIRST_SEASON}.
                    </p>
                </SectionHeader>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
                    <Feature
                        title="Race Replay"
                        description={`Follow ${CURRENT_SEASON} races on a track map or position chart, with pit stops, safety cars and tyre strategy.`}
                        href="/replay"
                        action="Watch a replay"
                    >
                        <Suspense><ReplayPreview /></Suspense>
                    </Feature>
                    <Feature
                        title="Title Race"
                        description="See how the points built up through a season, then predict the remaining races and watch the standings move."
                        href="/championship"
                        action="Run the numbers"
                    >
                        <Suspense><TitlePreview /></Suspense>
                    </Feature>
                    <Feature
                        title="Standings Archive"
                        description={`Driver and constructor tables from ${FIRST_SEASON} to ${CURRENT_SEASON}, with points, wins and podiums.`}
                        href="/standings"
                        action="View standings"
                        wholeCard={false}
                    >
                        <ArchivePreview />
                    </Feature>
                </div>

                <h3 className={`${LABEL} mt-12 mb-2`}>Also on Apex</h3>
                <ul className="grid grid-cols-1 border-t border-white/10 md:grid-cols-2 md:gap-x-10">
                    {MORE.map(item => (
                        <li key={item.href} className="border-b border-white/10">
                            <Link href={item.href} className="group flex h-full items-center justify-between gap-6 py-5">
                                <span>
                                    <span className="block font-condensed text-xl font-extrabold uppercase italic text-white transition-colors group-hover:text-[#FF1801]">{item.title}</span>
                                    <span className="mt-1 block text-sm leading-relaxed text-gray-500">{item.description}</span>
                                </span>
                                <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-gray-600 transition-all group-hover:translate-x-1 group-hover:text-[#FF1801]" />
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
