"use client";
import { memo, useEffect, useRef, useState } from 'react';
import { gridPosition, isClassified, replayColor, runningOrder } from '../lib/replay';

const SURFACE = '#111111';

// Position (down) against laps (across), with one dot per driver at the current step.
function PositionChart({ replay, step, selected, onSelect, duration }) {
    const [width, setWidth] = useState(800);
    const frame = useRef(null);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(frame.current);
        return () => observer.disconnect();
    }, []);

    const { drivers, totalLaps } = replay;
    const result = totalLaps + 1;
    const compact = width < 560;
    const row = compact ? 18 : 24;
    const margin = { top: 16, bottom: 26, left: 26, right: compact ? 34 : 44 };
    const plotWidth = Math.max(width - margin.left - margin.right, 50);
    const height = margin.top + margin.bottom + row * (drivers.length - 1);

    const x = (at) => margin.left + (at / result) * plotWidth;
    const y = (position) => margin.top + (position - 1) * row;

    // [step, position] pairs for everything a driver has done up to now.
    const trace = (driver) => {
        const points = [[0, gridPosition(driver, drivers.length)]];
        driver.positions.slice(0, step).forEach((position, i) => points.push([i + 1, position]));
        if (step === result && isClassified(driver)) points.push([result, driver.finish]);
        return points;
    };

    const states = Object.fromEntries(runningOrder(replay, step).map(r => [r.driver.id, r]));
    // The selected driver is drawn last so that nothing covers it.
    const ordered = [...drivers].sort((a, b) => (a.id === selected) - (b.id === selected));
    const lapStep = Math.max(1, Math.ceil(totalLaps / Math.floor(plotWidth / 34)));
    const glow = (color) => ({ filter: `drop-shadow(0 0 3px ${color}) drop-shadow(0 0 8px ${color})` });

    return (
        <div ref={frame} className="w-full">
            <svg
                width={width}
                height={height}
                role="img"
                aria-label={`Race positions by lap for ${replay.raceName}. The running order list gives the same positions as text.`}
                className="block max-w-full"
            >
                {replay.safetyCars?.filter(p => p.from <= step).map(period => {
                    const from = x(period.from - 0.5);
                    const to = x(Math.min(period.to, step) + 0.5);
                    return (
                        <g key={`${period.type}-${period.from}`}>
                            <rect x={from} y={margin.top - 10} width={to - from} height={height - margin.top - margin.bottom + 20} fill="#FFD12E" opacity="0.1" />
                            <text x={from + 3} y={height - margin.bottom + 8} fontSize="9" fontWeight="700" fill="#FFD12E">{period.type}</text>
                        </g>
                    );
                })}
                {replay.redFlags.filter(lap => lap <= step).map(lap => (
                    <line key={lap} x1={x(lap)} x2={x(lap)} y1={margin.top - 10} y2={height - margin.bottom + 10} stroke="#FF1801" strokeWidth="2" />
                ))}

                {drivers.map((_, i) => (
                    <g key={i}>
                        <line x1={margin.left} x2={margin.left + plotWidth} y1={y(i + 1)} y2={y(i + 1)} stroke="#222222" />
                        <text x={margin.left - 8} y={y(i + 1)} dy="0.32em" textAnchor="end" fontSize="10" fill="#898781">{i + 1}</text>
                    </g>
                ))}
                {Array.from({ length: totalLaps }, (_, i) => i + 1).filter(lap => (lap === 1 || (lap % lapStep === 0 && lap > lapStep / 2)) && x(result) - x(lap) > 28).map(lap => (
                    <text key={lap} x={x(lap)} y={height - 4} textAnchor="middle" fontSize="10" fill="#898781">{lap}</text>
                ))}
                <text x={x(result)} y={height - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#c3c2b7">RES</text>
                <line x1={x(step)} x2={x(step)} y1={margin.top - 10} y2={height - margin.bottom + 10} stroke="#898781" strokeDasharray="3 3" />

                {ordered.map(driver => {
                    const color = replayColor(driver.teamId);
                    const chosen = driver.id === selected;
                    const state = states[driver.id].state;
                    const points = trace(driver);
                    const [lastStep, lastPosition] = points.at(-1);
                    const retired = state === 'out' || state === 'dns';
                    // Everyone gets a dot at the classification; unclassified ones are hollow.
                    const atResult = step === result;
                    const dotX = x(atResult ? result : lastStep);
                    const dotY = y(atResult ? driver.finish : lastPosition);

                    return (
                        <g key={driver.id} onClick={() => onSelect(driver.id)} className="cursor-pointer">
                            <polyline
                                points={points.map(([at, position]) => `${x(at)},${y(position)}`).join(' ')}
                                fill="none"
                                stroke={color}
                                strokeWidth={chosen ? 3.5 : 1.5}
                                strokeOpacity={chosen ? 1 : 0.5}
                                strokeLinejoin="round"
                                strokeLinecap="round"
                                style={chosen ? glow(color) : undefined}
                            />
                            {retired && !atResult ? (
                                // A cross marks where a car left the race.
                                <path
                                    d={`M${dotX - 4},${dotY - 4}l8,8m0,-8l-8,8`}
                                    stroke={color}
                                    strokeWidth={chosen ? 3 : 2}
                                    style={chosen ? glow(color) : undefined}
                                />
                            ) : (
                                <g
                                    className="motion-reduce:!transition-none"
                                    style={{ transform: `translate(${dotX}px, ${dotY}px)`, transition: `transform ${duration}ms linear` }}
                                >
                                    <circle r="11" fill="transparent" />
                                    {chosen && <circle r="10" fill="none" stroke={color} strokeWidth="2" style={glow(color)} />}
                                    {chosen && <circle r="7.5" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />}
                                    {atResult && !isClassified(driver)
                                        ? <circle r="4.5" fill={SURFACE} stroke={color} strokeWidth="2" />
                                        : <circle r={compact ? 5 : 6} fill={color} stroke={SURFACE} strokeWidth="1.5" />}
                                    <text
                                        x={chosen ? 13 : 9}
                                        dy="0.34em"
                                        fontSize={compact ? 9 : 10}
                                        fontWeight={chosen ? 900 : 600}
                                        fill={chosen ? '#FFFFFF' : '#c3c2b7'}
                                        stroke={SURFACE}
                                        strokeWidth="3"
                                        paintOrder="stroke"
                                    >
                                        {driver.code}
                                    </text>
                                </g>
                            )}
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

export default memo(PositionChart);
