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
    const selected = [params.d1, params.d2].map(id => drivers.find(d => d.driverId === id) || null);
    const key = `${season}-${selected.map(d => d?.driverId).join('-')}`;

    return (
        <main className="head-to-head">
            <PageWrapper>
                <PageHeader
                    title="Head to"
                    subtitle="Head"
                    eyebrow="Driver Comparison Tool"
                    watermark="VS"
                    description="Compare any two drivers across a season: points, wins, podiums, pole positions and fastest laps."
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
