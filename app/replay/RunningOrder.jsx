"use client";
import { memo } from 'react';
import TyreBadge from './TyreBadge';
import { formatLapTime, replayColor, runningOrder, tyreAt } from '../lib/replay';

const ROW = 32;

function Status({ row, step, stopped }) {
    const { driver, state, change, lapsDown } = row;
    if (state === 'grid') return <span className="text-gray-500">{driver.grid ? `Grid ${driver.grid}` : 'Pit lane'}</span>;
    if (state === 'out') return <span className="font-bold text-[#e66767]">OUT · L{driver.positions.length}</span>;
    if (state === 'dns') return <span className="font-bold text-gray-500">DNS</span>;
    if (state === 'finished') return <span className="text-gray-400">+{lapsDown} {lapsDown === 1 ? 'lap' : 'laps'}</span>;
    if (state === 'unclassified') return <span className="text-gray-500">Not classified</span>;
    if (state === 'classified') {
        if (!change) return <span className="text-gray-500">—</span>;
        return (
            <span className={change > 0 ? 'text-[#0ca30c]' : 'text-[#e66767]'}>
                {change > 0 ? '▲' : '▼'}{Math.abs(change)}
            </span>
        );
    }
    // The clock keeps running during a suspension, so that lap time means nothing.
    if (stopped) return <span className="font-bold text-[#FF1801]">RED FLAG</span>;
    if (driver.pits.some(pit => pit.lap === step)) {
        return <span className="rounded-sm bg-white text-black px-1.5 font-black">PIT</span>;
    }
    return <span className="text-gray-400 tabular-nums">{formatLapTime(driver.times[step - 1])}</span>;
}

function RunningOrder({ replay, step, selected, onSelect }) {
    const rows = runningOrder(replay, step);
    const rank = Object.fromEntries(rows.map(row => [row.driver.id, row]));
    const final = step > replay.totalLaps;

    return (
        // Rows keep a fixed DOM order and slide to their positions, so overtakes animate.
        <ol className="relative" style={{ height: ROW * replay.drivers.length }} aria-label={final ? 'Final classification' : 'Running order'}>
            {replay.drivers.map(driver => {
                const row = rank[driver.id];
                const tyre = !final && tyreAt(driver, Math.min(step, driver.positions.length));
                const chosen = driver.id === selected;
                const color = replayColor(driver.teamId);
                const stops = driver.pits.filter(pit => pit.lap <= step).length;
                const dimmed = row.state === 'out' || row.state === 'dns';

                return (
                    <li
                        key={driver.id}
                        className="absolute inset-x-0 top-0 px-1 transition-transform duration-300 motion-reduce:transition-none"
                        style={{ transform: `translateY(${(row.position - 1) * ROW}px)`, height: ROW, zIndex: chosen ? 1 : 0 }}
                    >
                        <button
                            type="button"
                            aria-pressed={chosen}
                            onClick={() => onSelect(driver.id)}
                            className={`flex w-full items-center gap-2 h-[28px] rounded-sm border px-2 text-xs cursor-pointer ${chosen ? 'bg-white/10' : 'border-transparent hover:bg-white/5'} ${dimmed ? 'opacity-60' : ''}`}
                            style={chosen ? { borderColor: color, boxShadow: `0 0 10px ${color}` } : undefined}
                        >
                            <span className="w-5 text-right font-condensed font-black text-sm tabular-nums text-gray-400">
                                <span className="sr-only">Position </span>{row.position}
                            </span>
                            <span
                                aria-hidden="true"
                                className="w-3 h-3 shrink-0 rounded-full"
                                style={{ background: color, boxShadow: chosen ? `0 0 0 2px #fff, 0 0 8px 3px ${color}` : 'none' }}
                            />
                            <span className="w-9 text-left font-condensed font-bold text-sm uppercase" title={`${driver.name}, ${driver.team}`}>{driver.code}</span>
                            <span className="flex items-center gap-1 w-14">
                                {tyre && <TyreBadge tyre={tyre} />}
                                {tyre && tyre.age !== null && <span className="text-[10px] tabular-nums text-gray-500" title="Laps on this set">{tyre.age}</span>}
                            </span>
                            <span className="w-11 text-left text-[10px] text-gray-500">{stops > 0 && !final ? `${stops} ${stops === 1 ? 'stop' : 'stops'}` : ''}</span>
                            <span className="ml-auto text-[11px] whitespace-nowrap"><Status row={row} step={step} stopped={replay.redFlags.includes(step)} /></span>
                        </button>
                    </li>
                );
            })}
        </ol>
    );
}

export default memo(RunningOrder);
