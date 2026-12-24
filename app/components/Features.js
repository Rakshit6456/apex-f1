import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import SectionHeader from './SectionHeader';
import { CURRENT_SEASON, FIRST_SEASON, SEASONS } from '../lib/season';

const PAGES = [
    {
        href: '/replay',
        title: 'Race replay',
        description: `Watch any ${CURRENT_SEASON} race lap by lap on a track map, with pit stops and tyres.`,
    },
    {
        href: '/championship',
        title: 'Title race',
        description: 'See how the points built up, round by round, in any season.',
    },
    {
        href: '/head-to-head',
        title: 'Head-to-head',
        description: 'Compare two drivers on qualifying, race finishes, points and wins.',
    },
];

// A short way into the pages the home page does not already show.
export default function Features() {
    return (
        <section aria-labelledby="features-title" className="border-t border-white/5 bg-[#0F0F0F] px-6 py-12 md:px-8 md:py-16">
            <div className="container mx-auto">
                <SectionHeader id="features-title" title="Look closer" />

                <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
                    <ul className="border-t border-white/10">
                        {PAGES.map(page => (
                            <li key={page.href} className="border-b border-white/10">
                                <Link href={page.href} className="group flex items-center justify-between gap-6 py-5">
                                    <span>
                                        <span className="block font-condensed text-2xl font-bold text-white">{page.title}</span>
                                        <span className="mt-1 block text-base leading-relaxed text-gray-400">{page.description}</span>
                                    </span>
                                    <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-gray-500 transition-all group-hover:translate-x-1 group-hover:text-[#FF1801]" />
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <div>
                        <h3 className="font-condensed text-2xl font-bold text-white">Past standings</h3>
                        <p className="mt-1 text-base leading-relaxed text-gray-400">Every championship table since {FIRST_SEASON}.</p>
                        <ul className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6">
                            {SEASONS.map(year => (
                                <li key={year}>
                                    <Link
                                        href={year === CURRENT_SEASON ? '/standings' : `/standings?season=${year}`}
                                        prefetch={false}
                                        aria-label={`${year} standings`}
                                        className="block rounded-sm border border-white/10 py-2 text-center font-condensed text-base font-semibold tabular-nums text-gray-300 transition-colors hover:border-[#FF1801] hover:text-white"
                                    >
                                        {year}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}
