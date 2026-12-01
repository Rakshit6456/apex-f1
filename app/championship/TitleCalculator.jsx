"use client";
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Trophy } from 'lucide-react';
import Select from '../components/Select';
import { POINTS, outlook, projectStandings } from '../lib/championship';
import { getPodiumColor } from '../utils/podiumColors';

const BUTTON = 'border border-white/15 rounded-sm px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-300 hover:bg-white/10 cursor-pointer';

const range = ({ best, worst }) => (best === worst ? `P${best}` : `P${best}–P${worst}`);

export default function TitleCalculator({ drivers, constructors, events, lastOrder }) {
    const [kind, setKind] = useState('drivers');
    const [picks, setPicks] = useState({});

    const entries = kind === 'drivers' ? drivers : constructors;
    const limits = useMemo(() => outlook(entries, events, kind), [entries, events, kind]);
    const projected = projectStandings(entries, events, picks, kind, drivers);
    const driverOptions = [{ value: '', label: 'Select driver' }, ...drivers.map(d => ({ value: d.id, label: d.name }))];
    const picked = Object.values(picks).some(order => order.some(Boolean));

    const choose = (event, index, driverId) => setPicks(previous => {
        const order = Array.from({ length: POINTS[event.type].length }, (_, i) => previous[event.key]?.[i] || '');
        // A driver can only finish once, so choosing them again moves them.
        const next = order.map(id => (id === driverId ? '' : id));
        next[index] = driverId;
        return { ...previous, [event.key]: next };
    });

    const fill = (event, order) =>
        setPicks(previous => ({ ...previous, [event.key]: order.slice(0, POINTS[event.type].length) }));

    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            {/* Finishing orders */}
            <div className="space-y-4">
                {events.map(event => (
                    <fieldset key={event.key} className="min-w-0 rounded-lg border border-white/10 bg-[#111] p-4">
                        <legend className="sr-only">{event.raceName} {event.type}</legend>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <h3 className="font-condensed font-black uppercase italic text-xl">
                                {event.raceName.replace('Grand Prix', 'GP')}
                                <span className="text-[#FF1801]"> · {event.type === 'sprint' ? 'Sprint' : 'Race'}</span>
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                <button type="button" className={BUTTON} onClick={() => fill(event, lastOrder)}>Repeat last race</button>
                                <button type="button" className={BUTTON} onClick={() => fill(event, drivers.map(d => d.id))}>Standings order</button>
                                <button type="button" className={BUTTON} onClick={() => fill(event, [])}>Clear</button>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {POINTS[event.type].map((points, index) => (
                                <div key={index} className="flex items-center gap-2 min-w-0">
                                    <span aria-hidden="true" className="w-8 shrink-0 font-condensed font-black text-gray-400">P{index + 1}</span>
                                    <Select
                                        aria-label={`${event.raceName} ${event.type === 'sprint' ? 'sprint' : 'race'} P${index + 1}`}
                                        value={picks[event.key]?.[index] || ''}
                                        options={driverOptions}
                                        onChange={driverId => choose(event, index, driverId)}
                                        className="flex-1 px-3 py-2 text-sm"
                                    />
                                    <span className="w-8 shrink-0 text-right text-xs tabular-nums text-[#FFCC00]">+{points}</span>
                                </div>
                            ))}
                        </div>
                    </fieldset>
                ))}
            </div>

            {/* Projected table */}
            <div className="rounded-lg border border-white/10 bg-[#111] overflow-hidden xl:sticky xl:top-24 order-first xl:order-none">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-white/10">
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
                    <button type="button" className={`${BUTTON} disabled:opacity-40`} disabled={!picked} onClick={() => setPicks({})}>Reset all</button>
                </div>

                <div className="max-h-[22rem] xl:max-h-[70vh] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                        <caption className="sr-only">{picked ? 'Projected' : 'Current'} {kind} standings</caption>
                        <thead className="sticky top-0 bg-[#161616]">
                            <tr className="text-[10px] uppercase tracking-widest text-gray-500">
                                <th scope="col" className="py-3 pl-3 pr-2">Pos</th>
                                <th scope="col" className="py-3 pr-2">{kind === 'drivers' ? 'Driver' : 'Team'}</th>
                                <th scope="col" className="py-3 pr-2 text-right">Total</th>
                                <th scope="col" className="py-3 pr-2 text-right hidden sm:table-cell">Max</th>
                                <th scope="col" className="py-3 pr-3 text-right">Can finish</th>
                            </tr>
                        </thead>
                        <tbody>
                            {projected.map((entry, index) => {
                                const limit = limits[entry.id];
                                const moved = entry.currentPosition - (index + 1);
                                return (
                                    <tr key={entry.id} className="border-t border-white/5">
                                        <td className="py-2.5 pl-3 pr-2 whitespace-nowrap">
                                            <span className="font-condensed font-black text-lg tabular-nums" style={{ color: getPodiumColor(index + 1) }}>{index + 1}</span>
                                            {moved > 0 && <span className="ml-1 inline-flex items-center text-[10px] text-[#0ca30c]"><ArrowUp size={10} aria-label="up" />{moved}</span>}
                                            {moved < 0 && <span className="ml-1 inline-flex items-center text-[10px] text-[#e66767]"><ArrowDown size={10} aria-label="down" />{-moved}</span>}
                                        </td>
                                        <td className="py-2.5 pr-2">
                                            <div className="font-condensed font-bold uppercase leading-tight">{entry.shortName}</div>
                                            {kind === 'drivers' && <div className="text-[10px] uppercase tracking-wider text-gray-500">{entry.team}</div>}
                                        </td>
                                        <td className="py-2.5 pr-2 text-right whitespace-nowrap tabular-nums">
                                            {entry.gained > 0 && <span className="mr-1.5 text-[10px] text-gray-400">+{entry.gained}</span>}
                                            <span className="font-condensed font-bold text-lg" style={{ color: getPodiumColor(index + 1) }}>{entry.points}</span>
                                        </td>
                                        <td className="py-2.5 pr-2 text-right text-xs tabular-nums text-gray-500 hidden sm:table-cell">{limit.maxPoints}</td>
                                        <td className="py-2.5 pr-3 text-right text-xs whitespace-nowrap">
                                            {limit.status === 'champion' ? (
                                                <span className="inline-flex items-center gap-1 font-bold text-[#FFCC00]"><Trophy size={12} />Champion</span>
                                            ) : (
                                                <span className={limit.status === 'contender' ? 'font-bold text-white' : 'text-gray-400'}>
                                                    {limit.status === 'contender' ? 'Title · ' : ''}{range(limit)}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="p-4 border-t border-white/10 text-[11px] leading-relaxed text-gray-500">
                    “Max” and “Can finish” come from the real standings and the points still available, not from your picks.
                    Each range is a limit for that {kind === 'drivers' ? 'driver' : 'team'} alone; not every combination can happen together.
                    Level points are split by Grand Prix wins, then second places, and so on.
                </p>
            </div>
        </div>
    );
}
