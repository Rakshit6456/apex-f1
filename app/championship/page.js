import { Suspense } from 'react';
import { ProgressionSection, CalculatorSection } from './sections';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import SeasonSelect from '../components/SeasonSelect';
import { Spinner } from '../components/DataStates';
import { CURRENT_SEASON, parseSeason } from '../lib/season';

export const metadata = { title: 'Title Race' };

function SectionTitle({ children, accent }) {
    return (
        <h2 className="text-3xl md:text-5xl font-black uppercase italic font-condensed">
            {children} <span className="text-[#FF1801]">{accent}</span>
        </h2>
    );
}

export default async function ChampionshipPage({ searchParams }) {
    const season = parseSeason((await searchParams).season);

    return (
        <main className="min-h-screen bg-[#0A0A0A] text-white selection:bg-[#FF1801] selection:text-white pb-20">
            <PageWrapper>
                <PageHeader
                    title="Title"
                    subtitle="Race"
                    eyebrow={`${CURRENT_SEASON} Championship`}
                    watermark="P1"
                    description="Replay how the points built up, then predict the remaining races and watch the standings move."
                />

                <section className="py-10 md:py-14" aria-label="Championship progression">
                    <div className="flex flex-wrap items-end justify-between gap-4 px-3 md:px-12 mb-6">
                        <SectionTitle accent="Progression">Points</SectionTitle>
                        <SeasonSelect path="/championship" season={season} />
                    </div>
                    <Suspense key={season} fallback={<Spinner label="Loading chart" />}>
                        <ProgressionSection year={season} />
                    </Suspense>
                </section>

                <section className="py-10 md:py-14 border-t border-white/5" aria-label="Title calculator">
                    <div className="px-3 md:px-12 mb-6">
                        <SectionTitle accent="Calculator">{CURRENT_SEASON} Title</SectionTitle>
                    </div>
                    <Suspense fallback={<Spinner label="Loading calculator" />}>
                        <CalculatorSection />
                    </Suspense>
                </section>
            </PageWrapper>
        </main>
    );
}
