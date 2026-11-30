"use client";
import { useEffect, useRef, useState } from 'react';
import { Table2 } from 'lucide-react';
import { niceStep } from '../utils/chart';

// Two colour-blind-checked colours; team colours would be identical for teammates.
const COLORS = ['#3987e5', '#d95926'];
const SURFACE = '#111111';

// Both drivers' points building up across the season.
export default function PairChart({ rounds, drivers }) {
    const [width, setWidth] = useState(800);
    const [active, setActive] = useState(null);
    const [showTable, setShowTable] = useState(false);
    const frame = useRef(null);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(frame.current);
        return () => observer.disconnect();
    }, []);

    const last = rounds.length - 1;
    const compact = width < 640;
    const height = compact ? 260 : 340;
    const margin = { top: 14, bottom: 28, left: 38, right: 46 };
    const plotWidth = Math.max(width - margin.left - margin.right, 50);
    const plotHeight = height - margin.top - margin.bottom;

    const peak = Math.max(1, ...rounds.flatMap(r => r.drivers.map(d => d.total)));
    const step = niceStep(peak);
    const top = Math.ceil(peak / step) * step;
    const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
    const x = (i) => margin.left + (last ? (i / last) * plotWidth : plotWidth / 2);
    const y = (value) => margin.top + plotHeight - (value / top) * plotHeight;
    const roundEvery = Math.max(1, Math.ceil(rounds.length / Math.floor(plotWidth / 34)));

    // Keep the two end labels from printing over each other.
    const ends = drivers.map((_, side) => y(rounds[last].drivers[side].total));
    if (Math.abs(ends[0] - ends[1]) < 14) {
        const middle = Math.min((ends[0] + ends[1]) / 2, margin.top + plotHeight - 7);
        const higher = ends[0] <= ends[1] ? 0 : 1;
        ends[higher] = middle - 7;
        ends[1 - higher] = middle + 7;
    }

    const clamp = (index) => Math.min(last, Math.max(0, index));
    const pointAt = (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setActive(clamp(Math.round(((event.clientX - box.left - margin.left) / plotWidth) * last)));
    };
    const onKeyDown = (event) => {
        const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (move) {
            event.preventDefault();
            setActive(current => clamp((current ?? last) + move));
        } else if (event.key === 'Escape') {
            setActive(null);
        }
    };

    const shown = active !== null && rounds[active] ? active : null;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <ul className="flex flex-wrap gap-4 text-xs font-bold uppercase tracking-wide">
                    {drivers.map((driver, side) => (
                        <li key={driver.id} className="flex items-center gap-2">
                            <span aria-hidden="true" className="w-4 h-[3px] rounded-full" style={{ background: COLORS[side] }} />
                            {driver.name}
                        </li>
                    ))}
                </ul>
                <button
                    type="button"
                    aria-pressed={showTable}
                    onClick={() => setShowTable(v => !v)}
                    className="inline-flex items-center gap-2 border border-white/15 rounded-sm px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-gray-300 hover:bg-white/10 cursor-pointer"
                >
                    <Table2 size={13} />{showTable ? 'Hide table' : 'Table'}
                </button>
            </div>

            <div ref={frame} className="relative w-full">
                <svg
                    width={width}
                    height={height}
                    role="img"
                    tabIndex={0}
                    aria-label={`Championship points by round for ${drivers[0].name} and ${drivers[1].name}. Use left and right arrow keys to read each round.`}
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

                    {drivers.map((driver, side) => (
                        <g key={driver.id}>
                            <polyline
                                points={rounds.map((r, i) => `${x(i)},${y(r.drivers[side].total)}`).join(' ')}
                                fill="none"
                                stroke={COLORS[side]}
                                strokeWidth="2"
                                strokeLinejoin="round"
                                strokeLinecap="round"
                            />
                            <circle cx={x(shown ?? last)} cy={y(rounds[shown ?? last].drivers[side].total)} r="4" fill={COLORS[side]} stroke={SURFACE} strokeWidth="2" />
                            <text x={x(last) + 9} y={ends[side]} dy="0.32em" fontSize="11" fontWeight="700" fill="#c3c2b7">{driver.code}</text>
                        </g>
                    ))}
                </svg>

                {shown !== null && (
                    <div
                        role="status"
                        className="pointer-events-none absolute top-2 z-10 rounded-sm border border-white/15 bg-black/90 px-3 py-2 shadow-xl"
                        style={x(shown) > width / 2 ? { right: width - x(shown) + 12 } : { left: x(shown) + 12 }}
                    >
                        <div className="text-[10px] uppercase tracking-widest text-gray-400 mb-1.5 whitespace-nowrap">R{rounds[shown].round} · {rounds[shown].name.replace('Grand Prix', 'GP')}</div>
                        {rounds[shown].drivers.map((d, side) => (
                            <div key={drivers[side].id} className="flex items-center gap-2 text-xs leading-5 whitespace-nowrap">
                                <span aria-hidden="true" className="w-3 h-[2px]" style={{ background: COLORS[side] }} />
                                <strong className="w-8 text-right tabular-nums text-white">{d.total}</strong>
                                <span className="text-gray-400">{drivers[side].code}</span>
                                <span className="text-gray-500 tabular-nums">+{d.gained} · {d.finish}{d.qualified ? ` · Q${d.qualified}` : ''}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showTable && (
                <div className="mt-4 overflow-x-auto rounded-lg border border-white/10">
                    <table className="w-full text-xs tabular-nums border-collapse">
                        <caption className="sr-only">Points, finish and qualifying position for each round</caption>
                        <thead>
                            <tr className="text-gray-400 text-left">
                                <th scope="col" className="px-3 py-2">Round</th>
                                {drivers.map(d => <th scope="col" key={d.id} className="px-3 py-2">{d.code}: total, finish, qualified</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {rounds.map(r => (
                                <tr key={r.round} className="border-t border-white/5">
                                    <th scope="row" className="px-3 py-2 text-left font-bold whitespace-nowrap">R{r.round} {r.name.replace('Grand Prix', 'GP')}</th>
                                    {r.drivers.map((d, side) => (
                                        <td key={drivers[side].id} className="px-3 py-2 text-gray-300 whitespace-nowrap">
                                            {d.total} · {d.finish} · {d.qualified ? `Q${d.qualified}` : '—'}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
