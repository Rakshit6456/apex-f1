"use client";
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { championPhoto2026, highlightImage } from '../data/highlights2026';
import { daysUntil, getRaceStart } from '../utils/race';
import { CURRENT_SEASON, NEXT_SEASON } from '../lib/season';

const TITLE = 'font-condensed font-extrabold leading-[0.9] tracking-tight text-white text-6xl sm:text-7xl lg:text-8xl';
const PRIMARY = 'group inline-flex items-center justify-center gap-3 rounded-sm bg-[#D91500] px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#FF1801]';

const longDate = (date) =>
    new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

function PrimaryLink({ href, children }) {
    return (
        <Link href={href} className={PRIMARY}>
            {children}
            <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
        </Link>
    );
}

function ChampionIntro({ champion, opener, now }) {
    const { entry, margin, runnerUp, rounds } = champion;
    const team = entry.Constructors?.at(-1)?.name;
    const days = opener && now ? daysUntil(opener, now) : null;

    return (
        <>
            <p className="mb-4 text-lg font-semibold text-[#F2C14E]">{CURRENT_SEASON} world champion</p>
            <h1 className={TITLE}>
                {entry.Driver.givenName.split(' ').at(-1)}{' '}<br />
                {entry.Driver.familyName}
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-gray-300">
                {entry.wins} {entry.wins === '1' ? 'win' : 'wins'} from {rounds} races{team && ` for ${team}`}
                {margin > 0 && runnerUp
                    ? `, and the title by ${margin} points from ${runnerUp.Driver.givenName} ${runnerUp.Driver.familyName}.`
                    : '.'}
            </p>
            <div className="mt-8 flex flex-col items-start gap-5">
                <PrimaryLink href="/championship">See how the title was won</PrimaryLink>
                {days !== null && (
                    <Link href={`/calendar?season=${NEXT_SEASON}`} className="text-base text-gray-300 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-[#FF1801]">
                        {days} {days === 1 ? 'day' : 'days'} to the {opener.raceName}, {longDate(opener.date)}
                    </Link>
                )}
            </div>
        </>
    );
}

function NextRaceIntro({ race, now }) {
    const left = now ? Math.max(0, getRaceStart(race) - now) : 0;
    const countdown = [
        ['days', Math.floor(left / 86400000)],
        ['hours', Math.floor(left / 3600000) % 24],
        ['minutes', Math.floor(left / 60000) % 60],
    ];

    return (
        <>
            <p className="mb-4 text-lg font-semibold text-gray-300">Next race, round {race.round}</p>
            <h1 className={TITLE}>{race.raceName}</h1>
            <p className="mt-6 text-lg leading-relaxed text-gray-300">
                {race.Circuit.circuitName}, {longDate(race.date)}
            </p>
            <dl className="mt-6 flex gap-8">
                {countdown.map(([unit, value]) => (
                    <div key={unit} className="flex flex-col-reverse">
                        <dt className="mt-1 text-sm text-gray-400">{unit}</dt>
                        <dd className="font-condensed text-5xl font-bold leading-none tabular-nums text-white">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="mt-8"><PrimaryLink href="/calendar">See the calendar</PrimaryLink></div>
        </>
    );
}

// Leads with whatever matters now: the next race, or the champion once the season is over.
export default function Hero({ nextRace, champion, opener, serverNow }) {
    // Starting from the server's clock keeps the first browser render identical.
    const [now, setNow] = useState(serverNow);

    useEffect(() => {
        const tick = () => setNow(Date.now());
        const first = setTimeout(tick, 0);
        const timer = setInterval(tick, 15000);
        return () => {
            clearTimeout(first);
            clearInterval(timer);
        };
    }, []);

    // The photo is chosen by hand, so it only shows for the driver who is in it.
    const photo = champion?.entry.Driver.driverId === championPhoto2026.driverId ? championPhoto2026 : null;

    return (
        <section className="relative flex min-h-[min(100svh,760px)] flex-col justify-end overflow-hidden bg-[#0A0A0A] lg:justify-center">
            {photo ? (
                <div className="relative mt-20 h-[42svh] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-auto lg:w-[70%]">
                    <Image
                        src={highlightImage(photo, 1920)}
                        alt={photo.alt}
                        fill
                        unoptimized
                        loading="eager"
                        fetchPriority="high"
                        className="object-cover object-[50%_0%] lg:object-[30%_0%]"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] to-transparent to-40%" />
                    {/* Keeps the menu readable over the photo */}
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-40 bg-gradient-to-b from-[#0A0A0A] via-[#0A0A0A]/80 to-transparent lg:block" />
                    <div aria-hidden="true" className="absolute inset-y-0 -left-1 right-0 hidden bg-gradient-to-r from-[#0A0A0A] to-transparent to-45% lg:block" />
                </div>
            ) : (
                <div className="relative mt-24 h-56 w-full lg:absolute lg:right-8 lg:top-1/2 lg:mt-0 lg:h-[26rem] lg:w-[52%] lg:-translate-y-1/2">
                    <Image
                        src="/images/car2.png"
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 100vw, 52vw"
                        loading="eager"
                        className="object-contain"
                    />
                </div>
            )}

            <div className="container relative z-10 mx-auto px-6 pb-14 pt-6 md:px-8 lg:pb-16 lg:pt-28">
                <div className="lg:max-w-[48%]">
                    {nextRace && <NextRaceIntro race={nextRace} now={now} />}
                    {!nextRace && champion && <ChampionIntro champion={champion} opener={opener} now={now} />}
                    {!nextRace && !champion && (
                        <>
                            <h1 className={TITLE}>Formula 1 {CURRENT_SEASON}</h1>
                            <p className="mt-6 max-w-md text-lg leading-relaxed text-gray-300">Standings, results and lap-by-lap race replays.</p>
                            <div className="mt-8"><PrimaryLink href="/results">See the results</PrimaryLink></div>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
