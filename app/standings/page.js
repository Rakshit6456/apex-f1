import { Suspense } from 'react';
import Link from 'next/link';
import StandingsTable from './StandingsTable';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import { Spinner } from '../components/DataStates';
import { CURRENT_SEASON } from '../lib/season';

export const metadata = { title: 'Championship Standings' };

const TABS = [
    { view: 'drivers', href: '/standings', label: 'Driver Standings' },
    { view: 'constructors', href: '/standings?view=constructors', label: 'Constructor Standings' },
];

export default async function StandingsPage({ searchParams }) {
    const view = (await searchParams).view === 'constructors' ? 'constructors' : 'drivers';

    return (
        <main className="min-h-screen bg-[#0A0A0A] text-white selection:bg-[#FF1801] selection:text-white pb-20">
            <PageWrapper>
                <PageHeader
                    title="World"
                    subtitle="Championship"
                    eyebrow={`${CURRENT_SEASON} Season`}
                    watermark={String(CURRENT_SEASON)}
                />

                <nav aria-label="Standings type" className="flex justify-center gap-3 md:gap-4 my-8 md:my-12 px-3">
                    {TABS.map(tab => (
                        <Link
                            key={tab.view}
                            href={tab.href}
                            scroll={false}
                            aria-current={view === tab.view ? 'page' : undefined}
                            className={`flex-1 sm:flex-none text-center px-3 sm:px-6 md:px-12 py-3 rounded-sm text-xs sm:text-sm font-bold uppercase font-condensed tracking-[0.15em] sm:tracking-[0.2em] transition-all duration-300 border ${view === tab.view ? 'bg-[#FF1801] text-white border-[#FF1801]' : 'border-white/10 text-gray-400 hover:text-white hover:border-white/30'}`}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </nav>

                <Suspense key={view} fallback={<Spinner label="Loading standings" />}>
                    <StandingsTable season={CURRENT_SEASON} view={view} />
                </Suspense>
            </PageWrapper>
        </main>
    );
}
