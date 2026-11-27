"use client";
import { useEffect, useRef } from 'react';
import Link from 'next/link';

export default function RaceTabs({ season, races, selectedRound }) {
    const scroller = useRef(null);

    // Bring the selected race into view, which matters most on narrow screens.
    useEffect(() => {
        const container = scroller.current;
        const active = container?.querySelector('[aria-current="page"]');
        if (!active) return;
        const offset = active.getBoundingClientRect().left - container.getBoundingClientRect().left;
        container.scrollLeft += offset - (container.clientWidth - active.clientWidth) / 2;
    }, [season, selectedRound]);

    return (
        <nav className="race-selector" aria-label="Races" ref={scroller}>
            <div className="race-tabs">
                {races.map((race) => (
                    <Link
                        key={race.round}
                        href={`/results?season=${season}&round=${race.round}`}
                        scroll={false}
                        prefetch={false}
                        aria-current={selectedRound === race.round ? 'page' : undefined}
                        className={`race-tab ${selectedRound === race.round ? 'active' : ''}`}
                    >
                        <span className="tab-round">Round {race.round.padStart(2, '0')}</span>
                        <span className="tab-name">{race.raceName.replace('Grand Prix', 'GP')}</span>
                        <span className="tab-date">{new Date(race.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span>
                    </Link>
                ))}
            </div>
        </nav>
    );
}
