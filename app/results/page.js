import { Suspense } from 'react';
import RaceReport from './RaceReport';
import PracticeSessions from './PracticeSessions';
import RaceTabs from './RaceTabs';
import PageHeader from '../components/PageHeader';
import SeasonSelect from '../components/SeasonSelect';
import { ErrorPanel, SnapshotNotice, Spinner } from '../components/DataStates';
import { getSchedule } from '../lib/data';
import { CURRENT_SEASON, parseSeason } from '../lib/season';
import { hasRaceFinished } from '../utils/race';
import './results.css';

export const metadata = { title: 'Race Results' };

export default async function ResultsPage({ searchParams }) {
    const params = await searchParams;
    const season = parseSeason(params.season);
    const { data: races, source } = await getSchedule(season);

    // An unknown or missing round falls back to the latest race that has been run.
    const selected = races.find(race => race.round === params.round)
        || races.findLast(race => hasRaceFinished(race))
        || races[0];
    const completed = races.filter(race => hasRaceFinished(race)).length;
    const key = `${season}-${selected?.round}`;

    return (
        <main className="results-container bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white">
            <PageHeader
                title="Race"
                subtitle="Results"
                eyebrow={`${season} Formula One Season`}
                watermark={String(season)}
            >
                {season !== CURRENT_SEASON && races.length > 0 && (
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
                        <span className="text-[#FFD700]">{completed}</span> of {races.length} rounds complete
                    </p>
                )}
                <SeasonSelect path="/results" season={season} />
            </PageHeader>

            {selected ? (
                <>
                    <RaceTabs season={season} races={races} selectedRound={selected.round} />
                    <SnapshotNotice source={source} what="calendar" />
                    <Suspense key={key} fallback={<Spinner label="Loading results" />}>
                        <RaceReport season={season} race={selected} />
                    </Suspense>
                    <Suspense key={`practice-${key}`} fallback={null}>
                        <PracticeSessions season={season} race={selected} />
                    </Suspense>
                </>
            ) : (
                <ErrorPanel title="Season unavailable" message={`The ${season} calendar could not be loaded.`} />
            )}
        </main>
    );
}
