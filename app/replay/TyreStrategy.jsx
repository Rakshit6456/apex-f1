"use client";
import { memo } from 'react';
import { TYRES, replayColor } from '../lib/replay';

// One bar per driver in finishing order, split into stints and revealed lap by lap.
function TyreStrategy({ replay, step, selected, onSelect }) {
    const { drivers, totalLaps, safetyCars } = replay;
    const percent = (laps) => `${(laps / totalLaps) * 100}%`;
    const shown = Math.min(step, totalLaps);
    const used = Object.keys(TYRES).filter(key => drivers.some(d => d.stints?.some(s => s.tyre === key)));

    if (used.length === 0) {
        return <p className="text-sm text-gray-500">Tyre data is not available for this race.</p>;
    }

    return (
        <div>
            <ul className="flex flex-wrap gap-4 mb-4 text-xs text-gray-400" aria-label="Tyre compounds">
                {used.map(key => (
                    <li key={key} className="flex items-center gap-1.5">
                        <span aria-hidden="true" className="inline-flex items-center justify-center w-5 h-5 rounded-sm text-[10px] font-black" style={{ background: TYRES[key].color, color: TYRES[key].ink }}>{TYRES[key].letter}</span>
                        {TYRES[key].name}
                    </li>
                ))}
            </ul>

            {safetyCars?.length > 0 && (
                <div className="flex items-center gap-2 px-1 mb-1">
                    <span className="w-14 shrink-0 text-[9px] font-bold uppercase tracking-widest text-[#FFD12E]">Safety</span>
                    <div className="relative flex-1 h-3">
                        {safetyCars.map(period => (
                            <span
                                key={`${period.type}-${period.from}`}
                                title={`${period.type === 'SC' ? 'Safety car' : 'Virtual safety car'}, laps ${period.from} to ${period.to}`}
                                className="absolute inset-y-0 rounded-sm bg-[#FFD12E]/70"
                                style={{ left: percent(period.from - 1), width: percent(period.to - period.from + 1) }}
                            />
                        ))}
                    </div>
                </div>
            )}

            <ul className="space-y-1">
                {[...drivers].sort((a, b) => a.finish - b.finish).map(driver => {
                    const chosen = driver.id === selected;
                    const color = replayColor(driver.teamId);
                    const summary = driver.stints
                        ?.map(s => `${TYRES[s.tyre].name} laps ${s.from} to ${s.to}`)
                        .join(', ') || 'no tyre data';

                    return (
                        <li key={driver.id}>
                            <button
                                type="button"
                                aria-pressed={chosen}
                                aria-label={`${driver.name}: ${summary}`}
                                onClick={() => onSelect(driver.id)}
                                className={`flex w-full items-center gap-2 rounded-sm border p-0.5 cursor-pointer ${chosen ? 'bg-white/10' : 'border-transparent hover:bg-white/5'}`}
                                style={chosen ? { borderColor: color, boxShadow: `0 0 10px ${color}` } : undefined}
                            >
                                <span className="flex items-center gap-1.5 w-14 shrink-0">
                                    <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
                                    <span className="font-condensed font-bold text-xs uppercase">{driver.code}</span>
                                </span>
                                <span className="relative block flex-1 h-5">
                                    {driver.stints?.map(stint => {
                                        const tyre = TYRES[stint.tyre];
                                        return (
                                            <span
                                                key={stint.from}
                                                title={`${tyre.name}, laps ${stint.from} to ${stint.to}${stint.age ? `, ${stint.age} laps old at fitting` : ''}`}
                                                className="absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-sm border-r-2 border-[#111] text-[10px] font-black"
                                                style={{ left: percent(stint.from - 1), width: percent(stint.to - stint.from + 1), background: tyre.color, color: tyre.ink }}
                                            >
                                                {tyre.letter}
                                            </span>
                                        );
                                    })}
                                    {!driver.stints && <span className="absolute inset-0 flex items-center text-[10px] text-gray-600">{driver.status === 'Did not start' ? 'Did not start' : 'No tyre data'}</span>}
                                    {/* Laps still to come are shaded. */}
                                    <span aria-hidden="true" className="absolute inset-y-0 right-0 bg-[#111]/80" style={{ left: percent(shown) }} />
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>

            <div className="flex gap-2 px-1 mt-1 text-[10px] text-gray-500">
                <span className="w-14 shrink-0">Lap</span>
                <div className="flex flex-1 justify-between tabular-nums">
                    <span>1</span><span>{Math.round(totalLaps / 2)}</span><span>{totalLaps}</span>
                </div>
            </div>
        </div>
    );
}

export default memo(TyreStrategy);
