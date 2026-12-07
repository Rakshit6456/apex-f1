"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PageHeader from "../components/PageHeader";
import PageWrapper from "../components/PageWrapper";
import RaceDetailsModal from "../components/RaceDetailsModal";
import { SnapshotNotice } from '../components/DataStates';
import { CURRENT_SEASON } from '../lib/season';
import { getCountryFlag } from '../utils/flags';
import { getRaceStart, hasRaceFinished, formatDateRange, daysUntil } from '../utils/race';

export default function CalendarView({ season, seasons, races, source, serverNow }) {
    // A season that has not started yet is shown without progress, filters or race details.
    const preview = season > CURRENT_SEASON;
    const [filter, setFilter] = useState('ALL'); // ALL, UPCOMING, PAST
    // Starting from the server's clock keeps the first browser render identical.
    const [now, setNow] = useState(() => new Date(serverNow));
    const [selectedRace, setSelectedRace] = useState(null);

    useEffect(() => {
        const tick = () => setNow(new Date());
        const first = setTimeout(tick, 0);
        const timer = setInterval(tick, 15000);
        return () => {
            clearTimeout(first);
            clearInterval(timer);
        };
    }, []);

    const nextRace = races.find(r => !hasRaceFinished(r, now)) || null;

    const filteredRaces = races.filter(race => {
        if (filter === 'UPCOMING') return !hasRaceFinished(race, now);
        if (filter === 'PAST') return hasRaceFinished(race, now);
        return true;
    });

    const completedRaces = races.filter(r => hasRaceFinished(r, now)).length;
    const remainingRaces = races.length - completedRaces;
    const progress = races.length ? (completedRaces / races.length) * 100 : 0;
    const countryCount = new Set(races.map(r => r.Circuit.Location.country)).size;

    const msToNext = nextRace ? Math.max(0, getRaceStart(nextRace) - now) : 0;
    const countdown = {
        days: nextRace && !nextRace.time ? daysUntil(nextRace, now) : Math.floor(msToNext / (1000 * 60 * 60 * 24)),
        hours: Math.floor(msToNext / (1000 * 60 * 60)) % 24,
        minutes: Math.floor(msToNext / (1000 * 60)) % 60,
    };

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white pb-20">
            <PageWrapper>
                <PageHeader
                    title="Race"
                    subtitle="Calendar"
                    eyebrow="World Championship Schedule"
                    watermark={String(season)}
                    description={`${races.length} rounds across ${countryCount} countries. ${preview ? `A first look at the ${season} season. Dates can still change.` : `Follow the complete ${season} F1 season schedule with all circuits and dates.`}`}
                >
                    <Stat label="TOTAL RACES" val={races.length} color="text-white" />
                    {preview ? (
                        <Stat label="SPRINTS" val={races.filter(r => r.Sprint).length} color="text-[#FF1801]" />
                    ) : (
                        <>
                            <Stat label="COMPLETED" val={completedRaces} color="text-yellow-400" />
                            <Stat label="REMAINING" val={remainingRaces} color="text-[#FF1801]" />
                        </>
                    )}
                </PageHeader>

                <SnapshotNotice source={source} what="calendar" />

            {seasons.length > 1 && (
                <nav aria-label="Calendar season" className="flex gap-2 px-6 md:px-12 py-3 border-b border-white/5">
                    {seasons.map(year => (
                        <Link
                            key={year}
                            href={year === CURRENT_SEASON ? '/calendar' : `/calendar?season=${year}`}
                            aria-current={year === season ? 'page' : undefined}
                            className={`px-6 py-2 border rounded-sm font-condensed text-sm font-black tracking-[0.2em] transition-colors ${year === season ? 'border-[#FF1801] bg-[#FF1801] text-white' : 'border-white/10 text-gray-400 hover:border-white/40 hover:text-white'}`}
                        >
                            {year}
                        </Link>
                    ))}
                </nav>
            )}

            {/* Next Race Banner */}
            {nextRace && (
                <section className="bg-gradient-to-r from-[#8B0000] to-[#FF1801] py-4 px-6 md:px-12 border-b border-white/10 relative overflow-hidden">
                    <div className="container-custom flex flex-col lg:flex-row items-center justify-between gap-3 lg:gap-8 relative z-10">
                        <div className="text-center lg:text-left">
                            <span className="text-white/60 font-condensed text-[10px] tracking-[0.4em] uppercase font-bold">Next Race</span>
                            <h2 className="text-2xl md:text-3xl font-black text-white font-condensed uppercase italic tracking-tight">{nextRace.raceName}</h2>
                            <p className="text-white/80 font-condensed tracking-widest text-[10px] md:text-xs uppercase mt-1">
                                {getCountryFlag(nextRace.Circuit.Location.country)} {nextRace.Circuit.Location.locality}, {nextRace.Circuit.Location.country} · Round {nextRace.round}
                            </p>
                        </div>

                        <div className="flex space-x-4 md:space-x-6 items-center bg-black/20 backdrop-blur-md px-5 py-2.5 rounded-sm border border-white/10">
                            <div className="text-center">
                                <span className="block text-2xl md:text-3xl font-black text-white font-condensed leading-none">
                                    {String(countdown.days).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] md:text-[10px] text-white/50 font-bold tracking-widest uppercase">Days</span>
                            </div>
                            {nextRace.time && (
                                <>
                            <div className="h-8 md:h-10 w-[1px] bg-white/10"></div>
                            <div className="text-center">
                                <span className="block text-2xl md:text-3xl font-black text-white font-condensed leading-none">
                                    {String(countdown.hours).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] md:text-[10px] text-white/50 font-bold tracking-widest uppercase">Hrs</span>
                            </div>
                            <div className="h-8 md:h-10 w-[1px] bg-white/10"></div>
                            <div className="text-center">
                                <span className="block text-2xl md:text-3xl font-black text-white font-condensed leading-none">
                                    {String(countdown.minutes).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] md:text-[10px] text-white/50 font-bold tracking-widest uppercase">Min</span>
                            </div>
                                </>
                            )}
                        </div>

                        <div className="text-center lg:text-right">
                            <div className="text-lg md:text-xl font-black text-white font-condensed tracking-widest uppercase italic">
                                {new Date(nextRace.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
                            </div>
                            <div className="text-[9px] md:text-[10px] text-white/60 font-condensed tracking-[0.1em] md:tracking-[0.2em] uppercase font-bold mt-1 max-w-[200px] md:max-w-none mx-auto">{`// ${nextRace.Circuit.circuitName}`}</div>
                        </div>
                    </div>
                </section>
            )}

            {/* Season Progress (the race counts are in the page header) */}
            {!preview && (<>
            <section className="py-3 px-6 md:px-12 bg-[#0D0D0D] border-b border-white/5">
                <div className="container-custom flex items-center gap-4">
                    <h3 className="text-sm font-black text-white font-condensed italic uppercase tracking-wide whitespace-nowrap">Season Progress</h3>
                    <div
                        role="progressbar"
                        aria-label="Season progress"
                        aria-valuemin={0}
                        aria-valuemax={races.length}
                        aria-valuenow={completedRaces}
                        className="flex-1 h-2 bg-white/5 border border-white/10 relative overflow-hidden"
                    >
                        <div
                            className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#8B0000] to-[#FF1801] transition-all duration-1000 ease-out"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <span className="text-sm font-black text-white font-condensed italic tabular-nums">{Math.round(progress)}%</span>
                </div>
            </section>

            {/* Filters */}
            <div className="relative z-40 bg-[#0A0A0A] py-3 px-6 md:px-12 border-b border-white/5">
                <div className="container-custom flex justify-center md:justify-end">
                    <div className="flex items-center space-x-4 md:space-x-6 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 whitespace-nowrap">
                        <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase">Filter:</span>
                        <div className="flex space-x-3">
                            {['ALL', 'UPCOMING', 'PAST'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    aria-pressed={filter === f}
                                    className={`px-4 sm:px-6 py-2 border rounded-sm text-[10px] font-black uppercase tracking-[0.2em] transition-all ${filter === f ? 'border-[#FF1801] text-white bg-[#FF1801]/10' : 'border-white/10 text-gray-500 hover:border-white/30'}`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            </>)}

            {/* Grid */}
            <section className="py-5 md:py-6 px-6 md:px-12">
                <div className="container-custom grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRaces.map((race, index) => {
                        const isPast = hasRaceFinished(race, now);
                        const isNext = race.round === nextRace?.round;

                        return (
                            <div
                                key={race.round}
                                {...(!preview && {
                                    onClick: () => setSelectedRace(race),
                                    role: 'button',
                                    tabIndex: 0,
                                    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedRace(race); } },
                                })}
                                className={`group relative bg-[#0F0F0F] border-t-4 transition-all ${preview ? '' : 'hover:-translate-y-1 cursor-pointer'} ${isPast ? 'opacity-50 border-gray-700' : isNext ? 'border-[#FF1801] bg-[#151515]' : 'border-white/10'}`}
                                style={{ animationDelay: `${index * 0.05}s` }}
                            >
                                {isNext && (
                                    <div className="absolute top-0 right-0 bg-[#FF1801] text-white text-[9px] font-black tracking-widest px-4 py-1.5 uppercase italic skew-x-[-15deg] origin-top-right transform translate-x-[2px]">
                                        Next Race
                                    </div>
                                )}

                                <div className="p-8">
                                    <div className="flex justify-between items-start mb-6">
                                        <span className="text-gray-500 font-condensed text-xs font-black tracking-[0.2em] uppercase">Round {race.round.padStart(2, '0')}</span>
                                        <span className={`text-[11px] font-black tracking-widest uppercase px-3 py-1 rounded-sm ${isPast ? 'bg-white/5 text-gray-500' : 'border border-[#FFD700] text-[#FFD700]'}`}>
                                            {isPast ? 'FINISHED' : preview && race.Sprint ? 'SPRINT' : 'UPCOMING'}
                                        </span>
                                    </div>

                                    <div className="text-4xl mb-4">{getCountryFlag(race.Circuit.Location.country)}</div>
                                    <h3 className="text-3xl font-black text-white font-condensed uppercase italic leading-tight mb-1 group-hover:text-[#FF1801] transition-colors">{race.raceName}</h3>
                                    <p className="text-gray-500 font-condensed text-sm uppercase tracking-widest mb-8">{race.Circuit.Location.locality}, {race.Circuit.Location.country}</p>

                                    <div className="flex justify-between items-end">
                                        <div>
                                            <div className={`text-xl font-black font-condensed uppercase italic ${isNext ? 'text-[#FF1801]' : 'text-gray-300'}`}>
                                                {formatDateRange(race)}
                                            </div>
                                            <div className="text-xs text-gray-500 font-bold tracking-widest uppercase">{season}</div>
                                        </div>
                                        {!isPast && (
                                            <div className={`text-xs font-black uppercase tracking-widest ${isNext ? 'text-[#FF1801]' : 'text-gray-600'}`}>
                                                {getRaceStart(race) > now ? `IN ${race.time ? Math.ceil((getRaceStart(race) - now) / (1000 * 60 * 60 * 24)) : daysUntil(race, now)} DAYS` : 'RACE DAY'}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="px-8 py-5 bg-black/40 border-t border-white/5 flex justify-between items-center group-hover:bg-[#FF1801]/5 transition-colors">
                                    <span className="text-xs text-gray-600 font-bold uppercase tracking-widest truncate max-w-[180px]">{race.Circuit.circuitName}</span>
                                    {!preview && <span className="text-xs text-[#FF1801] font-black uppercase tracking-widest italic opacity-0 group-hover:opacity-100 transition-all">Details →</span>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
            </PageWrapper>

            <RaceDetailsModal
                race={selectedRace}
                isOpen={!!selectedRace}
                onClose={() => setSelectedRace(null)}
            />
        </main>
    );
}

function Stat({ label, val, color }) {
    return (
        <div className="flex flex-col">
            <div className={`text-3xl md:text-4xl font-black ${color} font-condensed italic leading-none`}>{val}</div>
            <div className="text-[9px] text-gray-600 font-bold tracking-[0.3em] uppercase mt-1">{label}</div>
        </div>
    );
}
