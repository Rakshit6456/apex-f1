import { Suspense } from 'react';
import { connection } from 'next/server';
import Hero from "./components/Hero";
import Standings from "./components/Standings";
import RecentRaces from "./components/RecentRaces";
import SeasonHighlights from "./components/SeasonHighlights";
import Features from "./components/Features";
import PageWrapper from "./components/PageWrapper";
import { ErrorPanel, SnapshotNotice, Spinner } from './components/DataStates';
import { getNextSchedule, getSchedule, getStandings, getRecentRaces } from './lib/data';
import { getSafetyCarCounts } from './lib/openf1';
import { getDriverPhotos } from './lib/driverPhotos';
import { crownedChampion } from './lib/championship';
import { CURRENT_SEASON } from './lib/season';
import { hasRaceFinished } from './utils/race';

async function NextRaceHero() {
  const { data: schedule } = await getSchedule(CURRENT_SEASON);
  const now = new Date();
  const nextRace = schedule.find(race => !hasRaceFinished(race, now)) || null;
  // With no race left to count down to, the hero names the champion instead.
  const champion = nextRace
    ? null
    : crownedChampion(schedule, (await getStandings(CURRENT_SEASON, 'drivers')).data, now);
  const opener = nextRace ? null : (await getNextSchedule()).data[0];
  return <Hero nextRace={nextRace} champion={champion} opener={opener} serverNow={now.getTime()} />;
}

async function StandingsSection() {
  const [drivers, constructors, photos] = await Promise.all([
    getStandings(CURRENT_SEASON, 'drivers'),
    getStandings(CURRENT_SEASON, 'constructors'),
    getDriverPhotos(),
  ]);

  if (drivers.source === 'unavailable' && constructors.source === 'unavailable') {
    return <ErrorPanel title="Standings unavailable" />;
  }
  const stale = [drivers, constructors].find(result => result.source === 'snapshot');

  return (
    <>
      {stale && <SnapshotNotice source="snapshot" round={stale.data.round} what="standings" />}
      <Standings
        drivers={{ round: drivers.data.round, entries: drivers.data.entries.slice(0, 5) }}
        constructors={{ round: constructors.data.round, entries: constructors.data.entries.slice(0, 5) }}
        photos={photos}
      />
    </>
  );
}

// Safety car counts are a bonus, so never hold the results back for long.
const withDeadline = (promise, ms, fallback) =>
  Promise.race([promise, new Promise(resolve => setTimeout(resolve, ms, fallback))]);

async function RecentRacesSection() {
  const { data: races, source } = await getRecentRaces();
  if (source === 'unavailable') return <ErrorPanel title="Recent results unavailable" />;
  if (races.length === 0) return null;

  const safetyCars = await withDeadline(
    getSafetyCarCounts(CURRENT_SEASON, races.map(race => race.date)), 2500, {}
  );

  return (
    <>
      <SnapshotNotice source={source} what="results" />
      <RecentRaces races={races} safetyCars={safetyCars} />
    </>
  );
}

export default async function Home() {
  await connection(); // render per request: the countdown depends on the current time

  return (
    <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white">
      <PageWrapper>
        <Suspense fallback={<div className="min-h-[min(100svh,760px)]" />}>
          <NextRaceHero />
        </Suspense>

        <Suspense fallback={<Spinner label="Loading standings" />}>
          <StandingsSection />
        </Suspense>
        <SeasonHighlights />
        <Suspense fallback={<Spinner label="Loading recent races" />}>
          <RecentRacesSection />
        </Suspense>
        <Features />
      </PageWrapper>
    </main>
  );
}
