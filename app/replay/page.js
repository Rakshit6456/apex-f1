import ReplayView from './ReplayView';
import RaceSelect from './RaceSelect';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import { EmptyPanel } from '../components/DataStates';
import { replayIndex } from '../data/replayIndex';
import { CURRENT_SEASON } from '../lib/season';

export const metadata = { title: 'Race Replay' };

export default async function ReplayPage({ searchParams }) {
    const { round } = await searchParams;
    const races = replayIndex.filter(race => race.season === String(CURRENT_SEASON));
    // Only rounds listed in the index are ever loaded; anything else shows the latest.
    const selected = races.find(race => race.round === round) || races.at(-1);
    const replay = selected
        ? (await import(`../data/replays/${selected.season}-${selected.round}.json`)).default
        : null;

    return (
        <main className="min-h-screen bg-[#0A0A0A] text-white selection:bg-[#FF1801] selection:text-white pb-20">
            <PageWrapper>
                <PageHeader
                    title="Race"
                    subtitle="Replay"
                    eyebrow={`${CURRENT_SEASON} Season`}
                    watermark="LAP"
                    description="Watch the field move lap by lap, with pit stops, safety cars and tyre strategy."
                >
                    {selected && <RaceSelect races={races} round={selected.round} />}
                </PageHeader>

                <div className="px-3 md:px-12 py-6 md:py-10">
                    {replay ? (
                        <>
                            <h2 className="mb-4 text-2xl md:text-4xl font-black uppercase italic font-condensed">
                                {replay.raceName} <span className="text-[#FF1801]">· Round {replay.round}</span>
                            </h2>
                            <ReplayView key={replay.round} replay={replay} />
                        </>
                    ) : (
                        <EmptyPanel title="No replays yet" message="Replays appear after the race data has been synced." />
                    )}
                </div>
            </PageWrapper>
        </main>
    );
}
