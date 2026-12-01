import { Suspense } from 'react';
import { connection } from 'next/server';
import Hero from "./components/Hero";
import Standings from "./components/Standings";
import RecentRaces from "./components/RecentRaces";
import CircularGallery from "./components/CircularGallery";
import Features from "./components/Features";
import ShinyText from "./components/ShinyText";
import PageWrapper from "./components/PageWrapper";
import { ErrorPanel, SnapshotNotice, Spinner } from './components/DataStates';
import { getSchedule, getStandings, getRecentRaces } from './lib/data';
import { getSafetyCarCounts } from './lib/openf1';
import { getDriverPhotos } from './lib/driverPhotos';
import { CURRENT_SEASON } from './lib/season';
import { hasRaceFinished } from './utils/race';

const highlightItems = [
  { image: "https://cdn-8.motorsport.com/images/mgl/YXypqgj6/s1200/charles-leclerc-ferrari-oscar-.webp", text: "Pre Season Testing" },
  { image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSLh1QjmZUWlBepduQwb1eWghFBZAeLt6uU4A&s", text: "Isack's first F1 podium" },
  { image: "https://news.files.bbci.co.uk/include/extra/shorthand/assets/sport/4aplcod5v0/assets/Ky0cFCp72T/f1-miami_4-900x600.jpg", text: "McLaren Dominance" },
  { image: "https://media.formula1.com/image/upload/t_16by9North/c_lfill,w_3392/q_auto/v1740000000/trackside-images/2025/F1_Grand_Prix_of_Italy/2234141875.webp", text: "Max's Comeback" },
  { image: "https://media.formula1.com/image/upload/t_16by9North/c_lfill,w_3392/q_auto/v1740000000/trackside-images/2025/F1_Grand_Prix_Of_China___Sprint__Qualifying/2206317183.webp", text: "Lewis shines in Red" },
  { image: "https://media.formula1.com/image/upload/t_16by9North/c_lfill,w_3392/q_auto/v1740000000/trackside-images/2025/F1_Grand_Prix_of_Brazil/2245877437.webp", text: "Lando World Champion" },
  { image: "https://media.formula1.com/image/upload/t_16by9Centre/f_auto/q_auto/v1758466180/trackside-images/2025/F1_Grand_Prix_of_Azerbaijan/2236574109.jpg", text: "Smooth Operation" },
  { image: "https://www.thetimes.com/imageserver/image/%2F7180847d-5042-44cf-9dc2-bbe4bd45019c.jpg?crop=3099%2C3099%2C775%2C0", text: "Nico Podium" }
];

async function NextRaceHero() {
  const { data: schedule } = await getSchedule(CURRENT_SEASON);
  const now = new Date();
  const nextRace = schedule.find(race => !hasRaceFinished(race, now)) || null;
  return <Hero nextRace={nextRace} serverNow={now.getTime()} />;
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
    <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white pb-20">
      <PageWrapper>
        <Suspense fallback={<Hero nextRace={null} />}>
          <NextRaceHero />
        </Suspense>
        <Features />

        {/* Season Highlights Gallery */}
        <section className="h-[450px] md:h-[600px] w-full relative bg-black/50 py-10 md:py-20 border-y border-white/5 overflow-hidden">
          <div className="absolute top-6 md:top-10 left-1/2 -translate-x-1/2 z-10 text-center w-full px-4">
            <h2 className="text-3xl md:text-5xl font-extrabold text-white uppercase italic tracking-tighter font-condensed">
              2025 <ShinyText text="Season Highlights" className="text-[#FF1801] inline-block" />
            </h2>
          </div>

          <CircularGallery
            items={highlightItems}
            bend={3}
            textColor="#FF1801"
            font="bold 16px var(--font-barlow-condensed)"
          />
        </section>

        <Suspense fallback={<Spinner label="Loading standings" />}>
          <StandingsSection />
        </Suspense>
        <Suspense fallback={<Spinner label="Loading recent races" />}>
          <RecentRacesSection />
        </Suspense>
      </PageWrapper>
    </main>
  );
}
