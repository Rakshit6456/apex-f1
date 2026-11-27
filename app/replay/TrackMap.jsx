"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import { carAt, gridPosition, pointOnTrack, replayColor, safetyCarAt, smoothTrack, timeAt } from '../lib/replay';

const SURFACE = '#111111';
const PAD = 45;

// The circuit drawn from real car coordinates, with every driver moving round it.
// Cars are placed from their lap times, so positions within a lap are estimates.
export default function TrackMap({ replay, timeline, clock, selected, onSelect, showNames }) {
    const [width, setWidth] = useState(700);
    const [maxHeight, setMaxHeight] = useState(620);
    const frame = useRef(null);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(frame.current);
        // Keep the whole circuit on screen below the playback controls.
        const fit = () => setMaxHeight(Math.min(620, Math.max(320, window.innerHeight - 300)));
        fit();
        window.addEventListener('resize', fit);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', fit);
        };
    }, []);

    const { track, drivers, totalLaps } = replay;
    const path = useMemo(() => smoothTrack(track), [track]); // where the cars drive
    const boxWidth = Math.max(...track.map(p => p[0])) + PAD * 2;
    const boxHeight = Math.max(...track.map(p => p[1])) + PAD * 2;
    const height = Math.min(width * (boxHeight / boxWidth), maxHeight);
    // Track units per screen pixel, so dots and labels keep a readable size.
    const unit = Math.max(boxWidth / width, boxHeight / height);
    const compact = width < 560;

    const time = timeAt(timeline, clock);
    const atResult = clock >= totalLaps + 1;
    const onGrid = clock === 0;

    const cars = drivers.map(driver => {
        let car = carAt(driver, timeline.ends[driver.id], onGrid ? 0 : time, drivers.length);
        if (!car) return null;
        // Finished cars queue behind the line in classification order.
        if (car.finished) {
            if (!atResult && time > timeline.ends[driver.id].at(-1) + 4) return null;
            if (atResult) car = { ...car, progress: -0.012 * (driver.finish - 1) };
        } else if (onGrid) {
            car = { ...car, progress: -0.012 * (gridPosition(driver, drivers.length) - 1) - 0.004 };
        }
        const pitting = !car.finished && driver.pits.some(pit =>
            (pit.lap === car.lap + 1 && car.progress > 0.9) || (pit.lap === car.lap && car.progress < 0.08));
        const [x, y] = pointOnTrack(path, car.progress);
        return { driver, x, y, pitting, distance: car.lap + car.progress };
    }).filter(Boolean)
        // Leaders are drawn over backmarkers, and the selected driver over everyone.
        .sort((a, b) => (a.driver.id === selected) - (b.driver.id === selected) || a.distance - b.distance);

    // Where cars bunch up, name the selected driver first and then the leaders,
    // skipping any name that would be printed over another.
    const taken = [];
    const named = new Set();
    [...cars].reverse().forEach(({ driver, x, y, pitting }) => {
        const chosen = driver.id === selected;
        if (!(showNames || chosen || pitting)) return;
        const left = x / unit + (chosen ? 16 : 9);
        const box = { left, right: left + (pitting ? 50 : 28), top: y / unit - 15, bottom: y / unit - 3 };
        const clash = taken.some(other => box.left < other.right && box.right > other.left
            && box.top < other.bottom && box.bottom > other.top);
        if (clash && !chosen) return;
        taken.push(box);
        named.add(driver.id);
    });

    const outline = [...track, track[0]].map(([x, y]) => `${x},${y}`).join(' ');
    const [startX, startY] = track[0];
    const [aheadX, aheadY] = pointOnTrack(track, 0.025);
    // Rounded because trigonometry can differ slightly between the server and the browser.
    const heading = Math.round((Math.atan2(aheadY - startY, aheadX - startX) * 180) / Math.PI);
    const safetyCar = safetyCarAt(replay, Math.ceil(clock));
    const glow = (color) => ({ filter: `drop-shadow(0 0 3px ${color}) drop-shadow(0 0 8px ${color})` });

    return (
        <div ref={frame} className="w-full">
            <svg
                width={width}
                height={height}
                viewBox={`${-PAD} ${-PAD} ${boxWidth} ${boxHeight}`}
                role="img"
                aria-label={`Map of ${replay.circuitName} with each driver's estimated place on track. The running order list gives the positions as text.`}
                className="block max-w-full"
            >
                <g fill="none" strokeLinejoin="round" strokeLinecap="round">
                    <polyline points={outline} stroke={safetyCar ? '#FFD12E' : '#5a5a5a'} strokeWidth={14 * unit} />
                    <polyline points={outline} stroke="#262626" strokeWidth={10 * unit} />
                </g>
                {/* Start line, with an arrow showing the direction of travel */}
                <g transform={`translate(${startX} ${startY}) rotate(${heading}) scale(${unit})`}>
                    <line y1="-11" y2="11" stroke="#FFFFFF" strokeWidth="3" />
                    <path d="M10,-17l8,5l-8,5z" fill="#FFFFFF" />
                </g>

                {cars.map(({ driver, x, y, pitting }) => {
                    const color = replayColor(driver.teamId);
                    const chosen = driver.id === selected;
                    return (
                        <g
                            key={driver.id}
                            transform={`translate(${x} ${y}) scale(${unit})`}
                            onClick={() => onSelect(driver.id)}
                            className="cursor-pointer"
                        >
                            <circle r="11" fill="transparent" />
                            {chosen && <circle r="13" fill="none" stroke={color} strokeWidth="2.5" style={glow(color)} />}
                            {chosen && <circle r="9.5" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />}
                            <circle r={compact ? 5.5 : 7} fill={color} stroke={SURFACE} strokeWidth="1.5" />
                            {named.has(driver.id) && (
                                <text
                                    x={chosen ? 16 : 9}
                                    y={-5}
                                    fontSize={chosen ? 13 : compact ? 9 : 10}
                                    fontWeight={chosen ? 900 : 700}
                                    fill="#FFFFFF"
                                    stroke={SURFACE}
                                    strokeWidth="3"
                                    paintOrder="stroke"
                                >
                                    {driver.code}{pitting ? ' PIT' : ''}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}
