import { Suspense } from 'react';
import RaceReport from './RaceReport';
import PracticeSessions from './PracticeSessions';
import RaceTabs from './RaceTabs';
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
            <header className="results-header">
                <div className="header-watermark">{season}</div>
                <div className="header-content">
                    <div>
                        <div className="page-eyebrow">{season} Formula One Season</div>
                        <h1 className="page-title">RACE<br /><span>RESULTS</span></h1>
                    </div>

                    {season !== CURRENT_SEASON && races.length > 0 && (
                        <div className="header-stats">
                            <div className="header-stat">
                                <div className="header-stat-val" style={{ color: 'var(--yellow)' }}>{completed}</div>
                                <div className="header-stat-label">RACES COMPLETE</div>
                            </div>
                            <div className="header-stat">
                                <div className="header-stat-val" style={{ color: 'var(--white)' }}>{races.length}</div>
                                <div className="header-stat-label">TOTAL ROUNDS</div>
                            </div>
                        </div>
                    )}
                </div>
            </header>

            <section className="season-select-container">
                <SeasonSelect path="/results" season={season} />
            </section>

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
