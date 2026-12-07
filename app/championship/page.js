import { Suspense } from 'react';
import { ProgressionSection, CalculatorSection, SectionTitle } from './sections';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import SeasonSelect from '../components/SeasonSelect';
import { Spinner } from '../components/DataStates';
import { CURRENT_SEASON, parseSeason } from '../lib/season';

export const metadata = { title: 'Title Race' };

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
                    description="Follow how the points built up through a season, and see where the championship stands."
                />

                <section className="py-5" aria-label="Championship progression">
                    <div className="flex flex-wrap items-end justify-between gap-4 px-3 md:px-12 mb-3">
                        <SectionTitle accent="Progression">Points</SectionTitle>
                        <SeasonSelect path="/championship" season={season} />
                    </div>
                    <Suspense key={season} fallback={<Spinner label="Loading chart" />}>
                        <ProgressionSection year={season} />
                    </Suspense>
                </section>

                <section className="py-6 md:py-8 border-t border-white/5" aria-label="Championship outlook">
                    <Suspense fallback={<Spinner label="Loading championship" />}>
                        <CalculatorSection />
                    </Suspense>
                </section>
            </PageWrapper>
        </main>
    );
}
