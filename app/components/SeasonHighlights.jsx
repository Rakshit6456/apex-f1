'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Barlow_Condensed } from 'next/font/google';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import SectionHeader from './SectionHeader';
import { highlights2026, highlightImage } from '../data/highlights2026';

// The site font only ships upright, so load the true italic for the headlines.
const display = Barlow_Condensed({ subsets: ['latin'], weight: '900', style: 'italic' });

const ARROW = 'grid size-9 place-items-center md:size-11 rounded-sm border border-white/15 text-white transition-colors hover:border-[#FF1801] hover:bg-[#FF1801]';

export default function SeasonHighlights() {
    const [active, setActive] = useState(0);
    const strip = useRef(null);
    const touchX = useRef(null);
    const total = highlights2026.length;
    const moment = highlights2026[active];
    const step = (by) => setActive(index => (index + by + total) % total);

    // Scroll only the strip, never the page, to keep the selected thumbnail in view.
    useEffect(() => {
        const list = strip.current;
        const item = list.children[active];
        list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.clientWidth) / 2, behavior: 'smooth' });
    }, [active]);

    const onKeyDown = (event) => {
        if (event.key === 'ArrowLeft') step(-1);
        else if (event.key === 'ArrowRight') step(1);
        else return;
        event.preventDefault();
    };

    const onTouchEnd = (event) => {
        const moved = event.changedTouches[0].clientX - touchX.current;
        if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
    };

    return (
        <section aria-labelledby="highlights-title" className="flex h-[calc(100svh-4.5rem)] max-h-[860px] min-h-[480px] scroll-mt-[4.5rem] flex-col border-t border-white/5 bg-[#0A0A0A] px-6 py-5 md:px-8">
            <div className="container mx-auto flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
                <SectionHeader id="highlights-title" eyebrow="2026 In Review" title="Season" accent="Highlights" compact>
                    <div className="flex items-center gap-2 md:gap-4">
                        <p className="hidden font-condensed text-lg sm:block font-bold tabular-nums text-gray-500">
                            <span className="text-3xl text-white">{String(active + 1).padStart(2, '0')}</span> / {total}
                        </p>
                        <button type="button" onClick={() => step(-1)} aria-label="Previous moment" className={ARROW}>
                            <ArrowLeft size={18} aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => step(1)} aria-label="Next moment" className={ARROW}>
                            <ArrowRight size={18} aria-hidden="true" />
                        </button>
                    </div>
                </SectionHeader>

                <div
                    className="relative min-h-0 flex-1 overflow-hidden rounded-sm border border-white/10 bg-[#111]"
                    onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
                    onTouchEnd={onTouchEnd}
                >
                    {/* The neighbours are mounted too, so they are loaded before they fade in. */}
                    {highlights2026.map((item, index) => {
                        const distance = Math.abs(index - active);
                        if (Math.min(distance, total - distance) > 1) return null;
                        return (
                            <Image
                                key={item.round}
                                src={highlightImage(item, 1600)}
                                alt={index === active ? `${item.title}: ${item.detail}` : ''}
                                fill
                                unoptimized
                                className={`object-cover ${item.focus ?? 'object-top'} transition-[opacity,scale] duration-700 motion-reduce:transition-none ${index === active ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`}
                            />
                        );
                    })}
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                    <div key={moment.round} aria-live="polite" className="page-transition absolute inset-x-0 bottom-0 p-5 md:p-8">
                        <p className="mb-3 flex items-center gap-3 font-condensed text-sm font-bold uppercase tracking-[0.25em] text-white">
                            <span className="-skew-x-12 bg-[#FF1801] px-3 py-1">Round {moment.round}</span>
                            {moment.place}
                        </p>
                        <h3 className={`${display.className} max-w-4xl text-balance text-4xl uppercase leading-[0.88] text-white sm:text-5xl lg:text-7xl`}>
                            {moment.title}
                        </h3>
                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-300 md:text-base">{moment.detail}</p>
                    </div>
                </div>

                <ol ref={strip} className="relative mt-3 flex shrink-0 gap-3 overflow-x-auto [scrollbar-width:none]">
                    {highlights2026.map((item, index) => (
                        <li key={item.round} className="w-28 shrink-0 md:w-32">
                            <button
                                type="button"
                                onClick={() => setActive(index)}
                                aria-current={index === active ? 'true' : undefined}
                                aria-label={`Round ${item.round}, ${item.place}: ${item.title}`}
                                className={`group block w-full border-t-2 pt-2 text-left transition-colors ${index === active ? 'border-[#FF1801]' : 'border-white/10 hover:border-white/40'}`}
                            >
                                <span className="relative block aspect-video overflow-hidden rounded-sm">
                                    <Image
                                        src={highlightImage(item, 360)}
                                        alt=""
                                        fill
                                        unoptimized
                                        className={`object-cover transition-opacity ${index === active ? 'opacity-100' : 'opacity-40 group-hover:opacity-80'}`}
                                    />
                                </span>
                                <span className={`mt-1.5 block truncate font-condensed text-xs font-bold uppercase tracking-[0.1em] ${index === active ? 'text-white' : 'text-gray-500'}`}>
                                    <span className="text-[#FF1801]">R{item.round}</span> {item.place}
                                </span>
                            </button>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
