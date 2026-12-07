"use client";
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { daysUntil, getRaceStart } from '../utils/race';
import { CURRENT_SEASON, NEXT_SEASON } from '../lib/season';

function ChampionCard({ champion: { entry, margin } }) {
    return (
        <Link
            href="/championship"
            className="group relative lg:self-end max-w-full bg-black/60 backdrop-blur-xl rounded-xl px-5 xl:px-8 py-5 flex flex-wrap items-center justify-center gap-5 xl:gap-8 border border-[#F2C14E]/30 hover:border-[#F2C14E]/70 transition-colors shadow-2xl z-30"
        >
            <div>
                <span className="block text-[10px] uppercase text-[#F2C14E] font-bold tracking-[0.2em] font-condensed">{CURRENT_SEASON} World Champion</span>
                <span className="block text-2xl md:text-4xl font-extrabold italic uppercase text-white font-condensed leading-none mt-1">{entry.Driver.givenName.split(' ').at(-1)} {entry.Driver.familyName}</span>
                <span className="block text-[10px] md:text-xs text-gray-400 uppercase tracking-widest mt-1">{entry.Constructors?.at(-1)?.name}</span>
            </div>
            <dl className="flex gap-5 text-center sm:pl-5 xl:pl-8 sm:border-l border-white/10">
                {[['Points', entry.points], ['Wins', entry.wins], ['Margin', margin === null ? '–' : `+${margin}`]].map(([label, value]) => (
                    <div key={label} className="flex flex-col-reverse">
                        <dt className="text-[10px] uppercase text-[#FF1801] font-bold tracking-[0.2em] font-condensed">{label}</dt>
                        <dd className="text-2xl md:text-3xl font-extrabold text-white font-condensed tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>
        </Link>
    );
}

function OpenerCard({ race, now }) {
    const days = daysUntil(race, now);

    return (
        <Link
            href={`/calendar?season=${NEXT_SEASON}`}
            className="relative lg:self-end max-w-full mt-3 flex items-center gap-4 rounded-xl border border-white/10 bg-black/60 px-5 py-3 backdrop-blur-xl transition-colors hover:border-[#FF1801]/60 z-30"
        >
            <span className="text-2xl md:text-3xl font-extrabold text-white font-condensed tabular-nums">{days}</span>
            <span>
                <span className="block text-[10px] uppercase text-[#FF1801] font-bold tracking-[0.2em] font-condensed">{days === 1 ? 'Day' : 'Days'} to {NEXT_SEASON}</span>
                <span className="block text-xs md:text-sm text-white font-bold uppercase font-condensed">
                    {race.raceName} · {new Date(race.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}
                </span>
            </span>
        </Link>
    );
}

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

    const difference = nextRace && now ? Math.max(0, getRaceStart(nextRace) - now) : 0;
    const timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
    };

    return (
        <section className="relative min-h-[100svh] w-full bg-[#0A0A0A] overflow-hidden px-6 md:px-12 flex flex-col justify-center">
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/80 lg:via-transparent to-transparent z-10 pointer-events-none"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-transparent z-10 pointer-events-none"></div>


            <div className="container-custom grid grid-cols-1 lg:grid-cols-2 gap-12 relative z-20 pt-28 pb-16 lg:pb-12 md:px-12">

                {/* Left Content */}
                <div className="flex flex-col justify-center">
                    <div className="flex items-center space-x-4 mb-6">
                        <div className="w-8 md:w-12 h-[1px] bg-[#FF1801]"></div>
                        <span className="text-[#FF1801] uppercase tracking-[0.2em] md:tracking-[0.4em] text-[10px] md:text-xs font-bold font-condensed">{CURRENT_SEASON} Formula 1 Season</span>
                    </div>

                    <h1 className="text-5xl md:text-7xl xl:text-8xl 2xl:text-9xl font-black text-white leading-[0.85] mb-8 uppercase italic font-condensed ">
                        Your Pit Wall.<br />
                        <span className="text-[#FF1801]">Anywhere</span>
                    </h1>

                    <p className="text-gray-400 text-base md:text-lg max-w-xl mb-10 font-light leading-relaxed italic">
                        Real-time standings, race results, head-to-head drivers comparison.
                        <br className="hidden md:block" />
                        Everything F1 in one cockpit.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-6">
                        <Link
                            href="/results"
                            className="bg-[#B90E0A] hover:bg-[#FF1801] text-white text-center px-10 py-4 rounded-sm text-sm font-bold uppercase tracking-[0.2em] italic font-condensed skew-x-[-15deg] transition-all transform hover:scale-105 shadow-[6px_6px_0px_0px_rgba(0,0,0,0.5)]"
                        >
                            <span className="block skew-x-[15deg]">Explore Season</span>
                        </Link>
                    </div>
                </div>

                {/* Right Content - Car & Timer */}
                <div className="relative flex flex-col justify-center items-center min-h-[320px]">

                    {!nextRace && champion && <ChampionCard champion={champion} />}
                    {!nextRace && opener && now && <OpenerCard race={opener} now={now} />}

                    {/* Countdown Timer - Repositioned for mobile */}
                    {nextRace && (
                        <div className="relative lg:self-end max-w-full bg-black/60 backdrop-blur-xl rounded-xl px-5 xl:px-10 py-5 flex items-center justify-center gap-5 xl:gap-8 border border-white/5 shadow-2xl z-30">
                            <div className="text-center">
                                <span className="block text-2xl md:text-4xl font-extrabold text-white font-condensed tracking-tighter">{timeLeft.days}</span>
                                <span className="text-[10px] uppercase text-[#FF1801] font-bold tracking-[0.2em] font-condensed">Days</span>
                            </div>
                            <div className="h-8 md:h-10 w-[1px] bg-white/10"></div>
                            <div className="text-center">
                                <span className="block text-2xl md:text-4xl font-extrabold text-white font-condensed tracking-tighter">{String(timeLeft.hours).padStart(2, '0')}</span>
                                <span className="text-[10px] uppercase text-[#FF1801] font-bold tracking-[0.2em] font-condensed">Hrs</span>
                            </div>
                            <div className="h-8 md:h-10 w-[1px] bg-white/10"></div>
                            <div className="text-center">
                                <span className="block text-2xl md:text-4xl font-extrabold text-white font-condensed tracking-tighter">{String(timeLeft.minutes).padStart(2, '0')}</span>
                                <span className="text-[10px] uppercase text-[#FF1801] font-bold tracking-[0.2em] font-condensed">Min</span>
                            </div>
                            <div className="hidden sm:block pl-5 xl:pl-8 border-l border-white/10">
                                <div className="text-xs md:text-sm text-white font-bold uppercase font-condensed tracking-tight">{nextRace.raceName}</div>
                                <div className="text-[9px] md:text-[10px] text-gray-400 uppercase tracking-widest mb-1">{nextRace.Circuit.circuitName}</div>
                                <div className="text-[10px] md:text-xs text-[#FF1801] font-bold italic uppercase font-condensed">{new Date(nextRace.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</div>
                            </div>
                        </div>
                    )}



                    {/* Car Container - Responsive scaling */}
                    <div className="relative w-full h-48 md:h-64 lg:h-80 mt-12 scale-100 md:scale-110 xl:scale-125 translate-y-4 z-10">

                        {/* Shadow Layers */}
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[85%] h-12 md:h-16 bg-black/60 blur-3xl rounded-[100%] z-0"></div>
                        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[75%] h-6 md:h-8 bg-black/80 blur-xl rounded-[100%] z-0"></div>
                        <div className="absolute bottom-11 left-1/2 -translate-x-1/2 w-[65%] h-2 md:h-3 bg-black/100 blur-[3px] rounded-[100%] z-0 opacity-90"></div>

                        {/* Reflection */}
                        <div className="absolute -bottom-4 md:-bottom-6 left-1/2 -translate-x-1/2 w-full h-24 md:h-32 scale-y-[-0.6] opacity-[0.08] blur-[4px] pointer-events-none z-0">
                            <Image
                                src="/images/car2.png"
                                alt=""
                                fill
                                sizes="(max-width: 1024px) 100vw, 50vw"
                                className="object-contain"
                            />
                        </div>

                        {/* The F1 Car */}
                        <div className="relative w-full h-full z-10 pointer-events-none">
                            <Image
                                src="/images/car2.png"
                                alt="F1 Car"
                                fill
                                sizes="(max-width: 1024px) 100vw, 50vw"
                                className="object-contain"
                                loading="eager"
                                fetchPriority="high"
                            />
                        </div>
                    </div>
                </div>

            </div>

            {/* Decorative side line */}
            <div className="absolute left-0 top-20 bottom-20 w-[1px] bg-gradient-to-b from-transparent via-[#FF1801] to-transparent opacity-50 hidden lg:block"></div>
        </section>
    );
}
