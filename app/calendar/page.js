"use client";
import React, { useState, useEffect } from 'react';
import Navbar from "../components/Navbar";
import PageHeader from "../components/PageHeader";
import PageWrapper from "../components/PageWrapper";
import RaceDetailsModal from "../components/RaceDetailsModal";
import { getSeasonSchedule } from '../utils/f1Api';
import { getCountryFlag } from '../utils/flags';
import { getRaceStart, hasRaceFinished, formatDateRange } from '../utils/race';

export default function CalendarPage() {
    const [races, setRaces] = useState([]);
    const [filter, setFilter] = useState('ALL'); // ALL, UPCOMING, PAST
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(() => new Date());
    const [selectedRace, setSelectedRace] = useState(null);

    useEffect(() => {
        getSeasonSchedule('2026').then(schedule => {
            setRaces(schedule);
            setNow(new Date());
            setLoading(false);
        });
        const timer = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    if (loading) {
        return (
            <div className="bg-[#0A0A0A] min-h-screen flex items-center justify-center">
                <div className="text-[#FF1801] font-black font-condensed animate-pulse text-2xl tracking-[0.5em]">LOADING CALENDAR...</div>
            </div>
        );
    }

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
        days: Math.floor(msToNext / (1000 * 60 * 60 * 24)),
        hours: Math.floor(msToNext / (1000 * 60 * 60)) % 24,
        minutes: Math.floor(msToNext / (1000 * 60)) % 60,
    };

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white pb-20">
            <Navbar />
            <PageWrapper>
                <PageHeader
                    title="Race"
                    subtitle="Calendar"
                    eyebrow="World Championship Schedule"
                    watermark="2026"
                    description={`${races.length} rounds across ${countryCount} countries. Follow the complete 2026 F1 season schedule with all circuits and dates.`}
                >
                    <Stat label="TOTAL RACES" val={races.length} color="text-white" />
                    <Stat label="COMPLETED" val={completedRaces} color="text-yellow-400" />
                    <Stat label="REMAINING" val={remainingRaces} color="text-[#FF1801]" />
                </PageHeader>

            {/* Next Race Banner */}
            {nextRace && (
                <section className="bg-gradient-to-r from-[#8B0000] to-[#FF1801] py-10 md:py-12 px-6 md:px-12 border-b border-white/10 relative overflow-hidden">
                    <div className="container-custom flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
                        <div className="text-center lg:text-left">
                            <span className="text-white/60 font-condensed text-[10px] tracking-[0.4em] uppercase font-bold">Next Race</span>
                            <h2 className="text-3xl md:text-4xl font-black text-white font-condensed uppercase italic tracking-tight">{nextRace.raceName}</h2>
                            <p className="text-white/80 font-condensed tracking-widest text-[10px] md:text-xs uppercase mt-1">
                                {getCountryFlag(nextRace.Circuit.Location.country)} {nextRace.Circuit.Location.locality}, {nextRace.Circuit.Location.country} · Round {nextRace.round}
                            </p>
                        </div>

                        <div className="flex space-x-4 md:space-x-6 items-center bg-black/20 backdrop-blur-md p-4 md:p-6 rounded-sm border border-white/10">
                            <div className="text-center">
                                <span className="block text-2xl md:text-4xl font-black text-white font-condensed leading-none">
                                    {String(countdown.days).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] md:text-[10px] text-white/50 font-bold tracking-widest uppercase">Days</span>
                            </div>
                            <div className="h-8 md:h-10 w-[1px] bg-white/10"></div>
                            <div className="text-center">
                                <span className="block text-2xl md:text-4xl font-black text-white font-condensed leading-none">
                                    {String(countdown.hours).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] md:text-[10px] text-white/50 font-bold tracking-widest uppercase">Hrs</span>
                            </div>
                            <div className="h-8 md:h-10 w-[1px] bg-white/10"></div>
                            <div className="text-center">
                                <span className="block text-2xl md:text-4xl font-black text-white font-condensed leading-none">
                                    {String(countdown.minutes).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] md:text-[10px] text-white/50 font-bold tracking-widest uppercase">Min</span>
                            </div>
                        </div>

                        <div className="text-center lg:text-right">
                            <div className="text-lg md:text-xl font-black text-white font-condensed tracking-widest uppercase italic">
                                {new Date(nextRace.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
                            </div>
                            <div className="text-[9px] md:text-[10px] text-white/60 font-condensed tracking-[0.1em] md:tracking-[0.2em] uppercase font-bold mt-1 max-w-[200px] md:max-w-none mx-auto">// {nextRace.Circuit.circuitName}</div>
                        </div>
                    </div>
                </section>
            )}

            {/* Season Progress */}
            <section className="py-12 px-6 md:px-12 bg-[#0D0D0D] border-b border-white/5">
                <div className="container-custom">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4">
                        <h3 className="text-2xl font-black text-white font-condensed italic uppercase tracking-tight">Season Progress</h3>
                        <div className="flex gap-8 md:gap-12">
                            <div className="text-right">
                                <div className="text-2xl md:text-3xl font-black text-white font-condensed items-baseline">{completedRaces}</div>
                                <div className="text-[9px] text-gray-500 font-bold tracking-widest uppercase">Races Done</div>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl md:text-3xl font-black text-[#FF1801] font-condensed items-baseline">{remainingRaces}</div>
                                <div className="text-[9px] text-gray-500 font-bold tracking-widest uppercase">Races Left</div>
                            </div>
                        </div>
                    </div>
                    <div className="h-4 bg-white/5 border border-white/10 relative overflow-hidden">
                        <div
                            className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#8B0000] to-[#FF1801] transition-all duration-1000 ease-out flex items-center justify-end px-4"
                            style={{ width: `${progress}%` }}
                        >
                            <span className="text-[10px] md:text-xs font-black text-white font-condensed italic">{Math.round(progress)}%</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Filters */}
            <div className="relative z-40 bg-[#0A0A0A] py-6 px-6 md:px-12 border-b border-white/5">
                <div className="container-custom flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex border border-white/10 rounded-sm overflow-hidden w-full md:w-auto">
                        <button
                            onClick={() => setFilter('ALL')}
                            className={`flex-1 md:flex-none px-8 py-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all ${filter === 'ALL' ? 'bg-[#FF1801] text-white' : 'text-gray-500 hover:bg-white/5'}`}
                        >
                            Grid View
                        </button>
                    </div>

                    <div className="flex items-center space-x-4 md:space-x-6 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 whitespace-nowrap">
                        <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase">Filter:</span>
                        <div className="flex space-x-3">
                            {['ALL', 'UPCOMING', 'PAST'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`px-6 py-2 border rounded-sm text-[10px] font-black uppercase tracking-[0.2em] transition-all ${filter === f ? 'border-[#FF1801] text-white bg-[#FF1801]/10' : 'border-white/10 text-gray-500 hover:border-white/30'}`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid */}
            <section className="py-12 md:py-20 px-6 md:px-12">
                <div className="container-custom grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRaces.map((race, index) => {
                        const isPast = hasRaceFinished(race, now);
                        const isNext = race.round === nextRace?.round;

                        return (
                            <div
                                key={race.round}
                                onClick={() => setSelectedRace(race)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedRace(race); } }}
                                className={`group relative bg-[#0F0F0F] border-t-4 transition-all hover:-translate-y-1 cursor-pointer ${isPast ? 'opacity-50 border-gray-700' : isNext ? 'border-[#FF1801] bg-[#151515]' : 'border-white/10'}`}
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
                                            {isPast ? 'FINISHED' : 'UPCOMING'}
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
                                            <div className="text-xs text-gray-500 font-bold tracking-widest uppercase">2026</div>
                                        </div>
                                        {!isPast && (
                                            <div className={`text-xs font-black uppercase tracking-widest ${isNext ? 'text-[#FF1801]' : 'text-gray-600'}`}>
                                                {getRaceStart(race) > now ? `IN ${Math.ceil((getRaceStart(race) - now) / (1000 * 60 * 60 * 24))} DAYS` : 'RACE DAY'}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="px-8 py-5 bg-black/40 border-t border-white/5 flex justify-between items-center group-hover:bg-[#FF1801]/5 transition-colors">
                                    <span className="text-xs text-gray-600 font-bold uppercase tracking-widest truncate max-w-[180px]">{race.Circuit.circuitName}</span>
                                    <span className="text-xs text-[#FF1801] font-black uppercase tracking-widest italic opacity-0 group-hover:opacity-100 transition-all">Details →</span>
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
            <div className={`text-4xl md:text-5xl font-black ${color} font-condensed italic leading-none`}>{val}</div>
            <div className="text-[9px] text-gray-600 font-bold tracking-[0.3em] uppercase mt-2">{label}</div>
        </div>
    );
}
