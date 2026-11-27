"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Table2 } from 'lucide-react';

// A colour-blind-checked categorical order for dark backgrounds. Teammates share a
// team colour, so lines use these instead. A series keeps its colour while shown.
const SERIES_COLORS = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'];
const SURFACE = '#111111';
const DEFAULT_SERIES = 5;
const LABEL_GAP = 14;

const initialSlots = (entries) =>
    Object.fromEntries(entries.slice(0, DEFAULT_SERIES).map((entry, slot) => [entry.id, slot]));

// Round tick values: 1, 2, 2.5 or 5 times a power of ten.
const niceStep = (max) => {
    const rough = max / 4 || 1;
    const power = 10 ** Math.floor(Math.log10(rough));
    return [1, 2, 2.5, 5, 10].map(m => m * power).find(step => step >= rough);
};

// Push end labels apart so that close finishes stay readable.
const spreadLabels = (labels, bottom) => {
    const sorted = [...labels].sort((a, b) => a.y - b.y);
    sorted.forEach((label, i) => {
        label.labelY = i ? Math.max(label.y, sorted[i - 1].labelY + LABEL_GAP) : label.y;
    });
    for (let i = sorted.length - 1, limit = bottom; i >= 0; i--, limit -= LABEL_GAP) {
        sorted[i].labelY = Math.min(sorted[i].labelY, limit);
    }
    return sorted;
};

export default function ProgressionChart({ rounds, drivers, constructors }) {
    const [kind, setKind] = useState('drivers');
    const [slots, setSlots] = useState(() => ({
        drivers: initialSlots(drivers),
        constructors: initialSlots(constructors),
    }));
    const [width, setWidth] = useState(800);
    const [active, setActive] = useState(null); // round index under the crosshair
    const [replayAt, setReplayAt] = useState(null); // last round drawn while replaying
    const [showTable, setShowTable] = useState(false);
    const frame = useRef(null);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(frame.current);
        return () => observer.disconnect();
    }, []);

    const last = rounds.length - 1;
    const playing = replayAt !== null && replayAt < last;

    useEffect(() => {
        if (!playing) return;
        const timer = setTimeout(() => setReplayAt(n => n + 1), 350);
        return () => clearTimeout(timer);
    }, [playing, replayAt]);

    const entries = kind === 'drivers' ? drivers : constructors;
    const chosen = slots[kind];
    const series = useMemo(
        () => entries.filter(e => e.id in chosen).map(e => ({ ...e, color: SERIES_COLORS[chosen[e.id]] })),
        [entries, chosen]
    );
    const full = series.length >= SERIES_COLORS.length;

    const toggle = (id) => setSlots(previous => {
        const next = { ...previous[kind] };
        if (id in next) {
            delete next[id];
        } else {
            const used = new Set(Object.values(next));
            const free = SERIES_COLORS.findIndex((_, slot) => !used.has(slot));
            if (free === -1) return previous;
            next[id] = free;
        }
        return { ...previous, [kind]: next };
    });

    const compact = width < 640;
    const height = compact ? 280 : 340; // short enough to see whole on a laptop screen
    const margin = { top: 14, bottom: 28, left: 38, right: compact ? 14 : kind === 'drivers' ? 56 : 104 };
    const plotWidth = Math.max(width - margin.left - margin.right, 50);
    const plotHeight = height - margin.top - margin.bottom;

    const peak = Math.max(1, ...series.map(s => s.history[last] ?? 0), ...series.flatMap(s => s.history));
    const step = niceStep(peak);
    const top = Math.ceil(peak / step) * step;
    const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

    const x = (i) => margin.left + (last ? (i / last) * plotWidth : plotWidth / 2);
    const y = (value) => margin.top + plotHeight - (value / top) * plotHeight;

    const drawnTo = replayAt ?? last;
    const roundEvery = Math.max(1, Math.ceil(rounds.length / Math.floor(plotWidth / 34)));
    const labels = spreadLabels(
        series.map(s => ({ id: s.id, text: s.code, color: s.color, y: y(s.history[drawnTo]) })),
        margin.top + plotHeight
    );

    const pointAt = (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const ratio = (event.clientX - box.left - margin.left) / plotWidth;
        setActive(Math.min(drawnTo, Math.max(0, Math.round(ratio * last))));
    };

    const onKeyDown = (event) => {
        const moves = { ArrowLeft: -1, ArrowRight: 1 };
        if (event.key in moves) {
            event.preventDefault();
            setActive(current => Math.min(drawnTo, Math.max(0, (current ?? drawnTo) + moves[event.key])));
        } else if (event.key === 'Escape') {
            setActive(null);
        }
    };

    const shown = active !== null && active <= drawnTo && rounds[active] ? active : null;
    const readout = shown === null ? [] : [...series].sort((a, b) => b.history[shown] - a.history[shown]);

    const button = 'inline-flex items-center gap-2 border border-white/15 rounded-sm px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-gray-300 hover:bg-white/10 cursor-pointer';

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex border border-white/10 rounded-sm overflow-hidden">
                    {['drivers', 'constructors'].map(option => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={kind === option}
                            onClick={() => setKind(option)}
                            className={`px-4 py-2 text-[11px] font-black uppercase tracking-widest cursor-pointer ${kind === option ? 'bg-[#FF1801] text-white' : 'text-gray-400 hover:bg-white/5'}`}
                        >
                            {option}
                        </button>
                    ))}
                </div>
                <div className="flex gap-2">
                    <button type="button" className={button} onClick={() => { setActive(null); setReplayAt(playing ? null : 0); }}>
                        {playing ? <Pause size={13} /> : <Play size={13} />}
                        {playing ? 'Stop' : 'Replay season'}
                    </button>
                    <button type="button" className={button} aria-pressed={showTable} onClick={() => setShowTable(v => !v)}>
                        <Table2 size={13} />
                        {showTable ? 'Hide table' : 'Table'}
                    </button>
                </div>
            </div>

            <div className="rounded-lg border border-white/10 p-2 md:p-4" style={{ background: SURFACE }}>
                {/* Legend and series picker in one */}
                <div role="group" aria-label={`Choose up to ${SERIES_COLORS.length} ${kind}`} className="flex flex-wrap gap-1.5 mb-3">
                    {entries.map(entry => {
                        const on = entry.id in chosen;
                        return (
                            <button
                                key={entry.id}
                                type="button"
                                aria-pressed={on}
                                disabled={!on && full}
                                onClick={() => toggle(entry.id)}
                                title={entry.name}
                                className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-1.5 text-[11px] font-bold uppercase tracking-wide cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'border-white/30 text-white bg-white/5' : 'border-white/10 text-gray-500 hover:text-white'}`}
                            >
                                <span aria-hidden="true" className="w-3 h-[3px] rounded-full" style={{ background: on ? SERIES_COLORS[chosen[entry.id]] : '#444' }} />
                                {entry.code}
                            </button>
                        );
                    })}
                </div>
                {full && <p className="text-[11px] text-gray-500 mb-2">Eight lines is the limit. Remove one to add another.</p>}

                <div ref={frame} className="relative w-full">
                    <svg
                        width={width}
                        height={height}
                        role="img"
                        tabIndex={0}
                        aria-label={`Cumulative championship points by round for ${series.map(s => s.name).join(', ') || 'no selection'}. Use left and right arrow keys to read each round.`}
                        onPointerMove={pointAt}
                        onPointerDown={pointAt}
                        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
                        onKeyDown={onKeyDown}
                        onBlur={() => setActive(null)}
                        className="block max-w-full touch-pan-y focus-visible:outline-2 focus-visible:outline-[#FF1801]"
                    >
                        {ticks.map(tick => (
                            <g key={tick}>
                                <line x1={margin.left} x2={margin.left + plotWidth} y1={y(tick)} y2={y(tick)} stroke={tick ? '#2c2c2a' : '#52514e'} />
                                <text x={margin.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" fontSize="11" fill="#898781">{tick}</text>
                            </g>
                        ))}
                        {rounds.map((round, i) => (i % roundEvery === 0 ? (
                            <text key={round.round} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="#898781">R{round.round}</text>
                        ) : null))}

                        {shown !== null && <line x1={x(shown)} x2={x(shown)} y1={margin.top} y2={margin.top + plotHeight} stroke="#898781" />}

                        {series.map(s => (
                            <g key={s.id}>
                                <polyline
                                    points={s.history.slice(0, drawnTo + 1).map((value, i) => `${x(i)},${y(value)}`).join(' ')}
                                    fill="none"
                                    stroke={s.color}
                                    strokeWidth="2"
                                    strokeLinejoin="round"
                                    strokeLinecap="round"
                                />
                                <circle cx={x(shown ?? drawnTo)} cy={y(s.history[shown ?? drawnTo])} r="4" fill={s.color} stroke={SURFACE} strokeWidth="2" />
                            </g>
                        ))}

                        {!compact && labels.map(label => (
                            <g key={label.id}>
                                <polyline points={`${x(drawnTo) + 6},${label.y} ${x(drawnTo) + 12},${label.labelY}`} stroke={label.color} fill="none" />
                                <text x={x(drawnTo) + 15} y={label.labelY} dy="0.32em" fontSize="11" fontWeight="700" fill="#c3c2b7">{label.text}</text>
                            </g>
                        ))}
                    </svg>

                    {shown !== null && series.length > 0 && (
                        <div
                            role="status"
                            className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-sm border border-white/15 bg-black/90 px-3 py-2 shadow-xl"
                            style={x(shown) > width / 2 ? { right: width - x(shown) + 12 } : { left: x(shown) + 12 }}
                        >
                            <div className="text-[10px] uppercase tracking-widest text-gray-400 mb-1.5">R{rounds[shown].round} · {rounds[shown].name.replace('Grand Prix', 'GP')}</div>
                            {readout.map(s => (
                                <div key={s.id} className="flex items-center gap-2 text-xs leading-5">
                                    <span aria-hidden="true" className="w-3 h-[2px]" style={{ background: s.color }} />
                                    <strong className="w-10 text-right tabular-nums text-white">{s.history[shown]}</strong>
                                    <span className="text-gray-400 whitespace-nowrap">{s.shortName}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {series.length === 0 && <p className="text-center text-sm text-gray-500 py-3">Select a name above to draw its line.</p>}
            </div>

            {showTable && (
                <div className="mt-4 overflow-x-auto rounded-lg border border-white/10">
                    <table className="text-xs tabular-nums border-collapse w-full">
                        <caption className="sr-only">Cumulative points after each round</caption>
                        <thead>
                            <tr className="text-gray-400">
                                <th scope="col" className="sticky left-0 bg-[#111] text-left px-3 py-2">Name</th>
                                {rounds.map(round => <th scope="col" key={round.round} title={round.name} className="px-2 py-2 text-right">R{round.round}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {entries.map(entry => (
                                <tr key={entry.id} className="border-t border-white/5">
                                    <th scope="row" className="sticky left-0 bg-[#111] text-left px-3 py-2 whitespace-nowrap font-bold">{entry.shortName}</th>
                                    {entry.history.map((value, i) => <td key={rounds[i].round} className="px-2 py-2 text-right text-gray-300">{value}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
