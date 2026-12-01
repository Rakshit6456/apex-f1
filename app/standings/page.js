import { Suspense } from 'react';
import Link from 'next/link';
import StandingsTable from './StandingsTable';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import SeasonSelect from '../components/SeasonSelect';
import { Spinner } from '../components/DataStates';
import { CURRENT_SEASON, parseSeason } from '../lib/season';

export const metadata = { title: 'Championship Standings' };

const TABS = [
    { view: 'drivers', label: 'Driver Standings' },
    { view: 'constructors', label: 'Constructor Standings' },
];

// Defaults are left out, so the usual links stay short.
const tabHref = (view, season) => {
    const params = new URLSearchParams();
    if (view === 'constructors') params.set('view', view);
    if (season !== CURRENT_SEASON) params.set('season', season);
    return params.size ? `/standings?${params}` : '/standings';
};

export default async function StandingsPage({ searchParams }) {
    const params = await searchParams;
    const view = params.view === 'constructors' ? 'constructors' : 'drivers';
    const season = parseSeason(params.season);

    return (
        <main className="min-h-screen bg-[#0A0A0A] text-white selection:bg-[#FF1801] selection:text-white pb-20">
            <PageWrapper>
                <PageHeader
                    title="World"
                    subtitle="Championship"
                    eyebrow={`${season} Season`}
                    watermark={String(season)}
                >
                    <SeasonSelect path="/standings" season={season} params={view === 'constructors' ? { view } : undefined} />
                </PageHeader>

                <nav aria-label="Standings type" className="flex justify-center gap-3 md:gap-4 my-4 px-3">
                    {TABS.map(tab => (
                        <Link
                            key={tab.view}
                            href={tabHref(tab.view, season)}
                            scroll={false}
                            aria-current={view === tab.view ? 'page' : undefined}
                            className={`flex-1 sm:flex-none text-center px-3 sm:px-6 md:px-12 py-3 rounded-sm text-xs sm:text-sm font-bold uppercase font-condensed tracking-[0.15em] sm:tracking-[0.2em] transition-all duration-300 border ${view === tab.view ? 'bg-[#FF1801] text-white border-[#FF1801]' : 'border-white/10 text-gray-400 hover:text-white hover:border-white/30'}`}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </nav>

                <Suspense key={`${season}-${view}`} fallback={<Spinner label="Loading standings" />}>
                    <StandingsTable season={season} view={view} />
                </Suspense>
            </PageWrapper>
        </main>
    );
}
