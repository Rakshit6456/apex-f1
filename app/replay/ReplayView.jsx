"use client";
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Flag, Pause, Play, RotateCcw, SkipBack, SkipForward, TriangleAlert } from 'lucide-react';
import PositionChart from './PositionChart';
import TrackMap from './TrackMap';
import RunningOrder from './RunningOrder';
import TyreStrategy from './TyreStrategy';
import { TYRES, advance, buildTimeline, formatLapTime, formatRaceTime, replayColor, safetyCarAt, timeAt } from '../lib/replay';

const BASE_PACE = 5; // seconds of race shown per second of playback at 1×
const SPEEDS = [1, 2, 5, 10, 30]; // multiples of that pace

const CONTROL = 'inline-flex items-center justify-center h-9 min-w-8 sm:min-w-9 md:h-10 md:min-w-10 rounded-sm border border-white/15 text-gray-200 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer';
const PANEL = 'rounded-lg border border-white/10 bg-[#111] p-2 md:p-4';

export default function ReplayView({ replay }) {
    // Position on the timeline: 3.5 is half way round lap 4.
    const [clock, setClock] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [selected, setSelected] = useState(null);
    const [view, setView] = useState(replay.track ? 'track' : 'chart');
    const [showNames, setShowNames] = useState(true);
    const timeline = useMemo(() => buildTimeline(replay), [replay]);

    const { totalLaps, drivers } = replay;
    const end = totalLaps + 1;
    const step = Math.floor(clock); // last completed point, used by the lap-by-lap views
    const running = playing && clock < end;

    useEffect(() => {
        if (!running) return;
        let previous = null;
        let frame = requestAnimationFrame(function tick(now) {
            // Cap the gap so that returning to a background tab does not skip the race.
            const elapsed = previous === null ? 0 : Math.min(now - previous, 1000);
            previous = now;
            setClock(current => advance(timeline, current, (elapsed / 1000) * speed * BASE_PACE));
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [running, speed, timeline]);

    const select = useCallback((id) => setSelected(current => (current === id ? null : id)), []);
    const jump = (next) => {
        setPlaying(false);
        setClock(Math.min(end, Math.max(0, next)));
    };
    const togglePlay = () => {
        if (running) return setPlaying(false);
        if (clock >= end) setClock(0);
        setPlaying(true);
    };

    const lap = Math.min(Math.ceil(clock), totalLaps); // the lap being run
    const label = clock === 0 ? 'Starting grid' : clock >= end ? 'Classification' : `Lap ${lap} / ${totalLaps}`;
    const onTrack = clock > 0 && clock < end;
    const safetyCar = onTrack ? safetyCarAt(replay, lap) : null;
    const redFlag = onTrack && replay.redFlags.includes(lap);
    const driver = drivers.find(d => d.id === selected);
    // Arrow keys move the slider a whole lap, not a fraction of one.
    const onSliderKey = (event) => {
        const next = { ArrowLeft: Math.ceil(clock) - 1, ArrowDown: Math.ceil(clock) - 1, ArrowRight: step + 1, ArrowUp: step + 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        jump(next);
    };

    return (
        <div className="space-y-3">
            {/* Controls stay within reach while scrolling through the views */}
            <div className="sticky top-[72px] z-30 rounded-lg border border-white/10 bg-[#111]/95 backdrop-blur-md p-2 md:p-3">
                <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 md:gap-2">
                    <button type="button" className={CONTROL} onClick={() => jump(0)} disabled={clock === 0} aria-label="Back to the grid"><RotateCcw size={16} /></button>
                    <button type="button" className={CONTROL} onClick={() => jump(Math.ceil(clock) - 1)} disabled={clock === 0} aria-label="Previous lap"><SkipBack size={16} /></button>
                    <button type="button" onClick={togglePlay} aria-label={running ? 'Pause' : 'Play'} className={`${CONTROL} bg-[#FF1801] border-[#FF1801] hover:bg-[#B90E0A] px-2 sm:px-3 md:px-4 gap-2 text-xs font-black uppercase tracking-widest`}>
                        {running ? <Pause size={16} /> : <Play size={16} />}
                        <span className="hidden sm:inline">{running ? 'Pause' : 'Play'}</span>
                    </button>
                    <button type="button" className={CONTROL} onClick={() => jump(step + 1)} disabled={clock >= end} aria-label="Next lap"><SkipForward size={16} /></button>
                    <div role="group" aria-label="Playback speed" className="flex">
                        {SPEEDS.map(option => (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={speed === option}
                                onClick={() => setSpeed(option)}
                                className={`h-9 md:h-10 min-w-8 px-1.5 sm:px-2.5 md:px-3 border border-white/15 -ml-px text-xs font-bold cursor-pointer ${speed === option ? 'bg-white text-black' : 'text-gray-300 hover:bg-white/10'}`}
                            >
                                {option}×
                            </button>
                        ))}
                    </div>
                    <div className="w-full sm:w-auto sm:ml-auto flex items-center justify-end gap-2">
                        {safetyCar && (
                            <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#FFD12E] px-2 py-1 text-[10px] font-black uppercase tracking-widest text-black">
                                <TriangleAlert size={12} />{safetyCar.type === 'SC' ? 'Safety car' : 'VSC'}
                            </span>
                        )}
                        {redFlag && (
                            <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#FF1801] px-2 py-1 text-[10px] font-black uppercase tracking-widest">
                                <Flag size={12} />Red flag
                            </span>
                        )}
                        <span className="flex flex-row-reverse items-baseline gap-3 sm:block text-right">
                            <span className="block font-condensed font-black uppercase italic text-lg md:text-2xl leading-tight tabular-nums">{label}</span>
                            <span className="block text-[10px] uppercase tracking-widest text-gray-500 tabular-nums" title="Time spent racing, leaving out red flag stoppages">
                                Race time {formatRaceTime(timeAt(timeline, clock))}
                            </span>
                        </span>
                    </div>
                </div>
                <input
                    type="range"
                    min="0"
                    max={end}
                    step="0.01"
                    value={clock}
                    onChange={e => jump(Number(e.target.value))}
                    onKeyDown={onSliderKey}
                    aria-label="Race lap"
                    aria-valuetext={label}
                    style={{ '--fill': `${end ? (clock / end) * 100 : 0}%` }}
                    className="mt-2 md:mt-3 w-full"
                />
            </div>

            {driver ? (
                <div className={`${PANEL} flex flex-wrap items-center gap-x-6 gap-y-2`} style={{ borderColor: replayColor(driver.teamId) }}>
                    <div className="flex items-center gap-3">
                        <span aria-hidden="true" className="w-4 h-4 rounded-full" style={{ background: replayColor(driver.teamId), boxShadow: `0 0 0 2px #fff, 0 0 10px 4px ${replayColor(driver.teamId)}` }} />
                        <div>
                            <div className="font-condensed font-black uppercase italic text-xl leading-tight">{driver.name}</div>
                            <div className="text-[10px] uppercase tracking-widest text-gray-500">{driver.team}</div>
                        </div>
                    </div>
                    <Fact label="Grid" value={driver.grid || 'Pit lane'} />
                    <Fact label="Result" value={/^\d+$/.test(driver.classified) ? `P${driver.finish}` : driver.status} />
                    <Fact
                        label={step > 0 && step <= driver.positions.length ? `Lap ${step} time` : 'Best lap'}
                        value={formatLapTime(step > 0 && step <= driver.positions.length ? driver.times[step - 1] : bestLap(driver))}
                    />
                    <Fact label="Pit stops" value={driver.pits.length ? driver.pits.map(p => `L${p.lap}`).join(', ') : 'None'} />
                    <Fact label="Tyres" value={driver.stints?.map(s => TYRES[s.tyre].letter).join(' → ') || 'No data'} />
                    <button type="button" onClick={() => setSelected(null)} className="ml-auto text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:text-white cursor-pointer">Clear</button>
                </div>
            ) : (
                <p className="text-sm text-gray-500">Select a dot or a driver to highlight them.</p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-4 items-start">
                <section aria-label="Running order" className={`${PANEL} order-2 lg:order-1`}>
                    <h2 className="px-1 mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">{step === end ? 'Final classification' : 'Running order'}</h2>
                    <RunningOrder replay={replay} step={step} selected={selected} onSelect={select} />
                </section>
                <section aria-label="Race view" className={`${PANEL} order-1 lg:order-2 min-w-0 lg:sticky lg:top-52`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
                        <div role="group" aria-label="View" className="flex border border-white/10 rounded-sm overflow-hidden">
                            {[['track', 'Track map'], ['chart', 'Position chart']].map(([id, name]) => (
                                <button
                                    key={id}
                                    type="button"
                                    aria-pressed={view === id}
                                    disabled={id === 'track' && !replay.track}
                                    onClick={() => setView(id)}
                                    className={`px-3 py-2 text-[10px] font-black uppercase tracking-widest cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${view === id ? 'bg-[#FF1801] text-white' : 'text-gray-400 hover:bg-white/5'}`}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                        {view === 'track' && (
                            <label className="flex items-center gap-2 text-[11px] text-gray-400 cursor-pointer">
                                <input type="checkbox" checked={showNames} onChange={e => setShowNames(e.target.checked)} />
                                Driver names
                            </label>
                        )}
                    </div>
                    {view === 'track' ? (
                        <>
                            <TrackMap replay={replay} timeline={timeline} clock={clock} selected={selected} onSelect={select} showNames={showNames} />
                            <p className="px-1 mt-1 text-[11px] text-gray-600">
                                Track shape traced from car position data{replay.trackSeason !== replay.season ? ` at the ${replay.trackSeason} race` : ''}. Cars are placed using lap times, so spots within a lap are estimates.
                            </p>
                        </>
                    ) : (
                        <PositionChart replay={replay} step={step} selected={selected} onSelect={select} duration={300} />
                    )}
                    {!replay.track && <p className="px-1 mt-1 text-[11px] text-gray-500">No track map is available for this race.</p>}
                    <TeamLegend drivers={drivers} />
                </section>
            </div>

            {step === end && (
                <section className={PANEL} aria-label="Stewards' penalties">
                    <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">Why the classification can differ</h2>
                    <p className="text-sm text-gray-400 mb-2">Arrows show places gained or lost compared with the order on the road at the flag.</p>
                    {replay.penalties.length > 0 && (
                        <ul className="space-y-1 text-xs text-gray-300">
                            {replay.penalties.map(p => <li key={`${p.lap}-${p.message}`}>Lap {p.lap}: {p.message}</li>)}
                        </ul>
                    )}
                </section>
            )}

            <section aria-label="Tyre strategy" className={PANEL}>
                <h2 className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">Tyre strategy</h2>
                <TyreStrategy replay={replay} step={step} selected={selected} onSelect={select} />
            </section>

            {replay.safetyCars === null && <p className="text-xs text-gray-500">Safety car data is not available for this race.</p>}
        </div>
    );
}

const bestLap = (driver) => {
    const times = driver.times.filter(Boolean);
    return times.length ? Math.min(...times) : null;
};

function Fact({ label, value }) {
    return (
        <div>
            <div className="text-[9px] font-bold uppercase tracking-widest text-gray-500">{label}</div>
            <div className="text-sm font-bold tabular-nums">{value}</div>
        </div>
    );
}

const TeamLegend = memo(function TeamLegend({ drivers }) {
    const teams = [...new Map(drivers.map(d => [d.teamId, d.team]))];
    return (
        <ul aria-label="Team colours" className="flex flex-wrap gap-x-4 gap-y-1 mt-3 px-1">
            {teams.map(([id, name]) => (
                <li key={id} className="flex items-center gap-1.5 text-[11px] text-gray-400">
                    <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ background: replayColor(id) }} />
                    {name.replace(/ F1 Team$/, '')}
                </li>
            ))}
        </ul>
    );
});
