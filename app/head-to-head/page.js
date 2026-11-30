import { Suspense } from 'react';
import Comparison from './Comparison';
import DriverPicker from './DriverPicker';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import SeasonSelect from '../components/SeasonSelect';
import { ErrorPanel, SnapshotNotice, Spinner } from '../components/DataStates';
import { getDrivers } from '../lib/data';
import { parseSeason } from '../lib/season';
import './head-to-head.css';

export const metadata = { title: 'Head-to-Head' };

export default async function HeadToHeadPage({ searchParams }) {
    const params = await searchParams;
    const season = parseSeason(params.season);
    const { data: drivers, source } = await getDrivers(season);
    // Only ids found in the season's driver list are ever sent upstream.
    // A link naming the same driver twice keeps only the first.
    const selected = [params.d1, params.d2 === params.d1 ? null : params.d2]
        .map(id => drivers.find(d => d.driverId === id) || null);
    const key = `${season}-${selected.map(d => d?.driverId).join('-')}`;

    return (
        <main className="head-to-head">
            <PageWrapper>
                <PageHeader
                    title="Head to"
                    subtitle="Head"
                    eyebrow="Driver Comparison Tool"
                    watermark="VS"
                    description="Compare two drivers across a season: who qualified and finished ahead, points round by round, wins, podiums and poles."
                >
                    <SeasonSelect path="/head-to-head" season={season} />
                </PageHeader>

                {drivers.length === 0 ? (
                    <ErrorPanel title="Drivers unavailable" message={`The ${season} driver list could not be loaded.`} />
                ) : (
                    <>
                        <SnapshotNotice source={source} what="driver list" />
                        <Suspense
                            key={key}
                            fallback={
                                <>
                                    <DriverPicker season={season} drivers={drivers} selected={selected} />
                                    <Spinner label="Loading driver statistics" />
                                </>
                            }
                        >
                            <Comparison season={season} drivers={drivers} selected={selected} />
                        </Suspense>
                    </>
                )}
            </PageWrapper>
        </main>
    );
}
