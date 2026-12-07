import { connection } from 'next/server';
import CalendarView from './CalendarView';
import { ErrorPanel } from '../components/DataStates';
import { getNextSchedule, getSchedule } from '../lib/data';
import { CURRENT_SEASON, NEXT_SEASON } from '../lib/season';

export const metadata = { title: 'Race Calendar' };

export default async function CalendarPage({ searchParams }) {
    await connection(); // countdown and finished races depend on the current time
    const [{ season: requested }, next] = await Promise.all([searchParams, getNextSchedule()]);
    const preview = requested === String(NEXT_SEASON) && next.data.length > 0;
    const { data: races, source } = preview
        ? { data: next.data, source: 'live' }
        : await getSchedule(CURRENT_SEASON);
    const now = new Date();

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white pb-20">
            {races.length === 0 ? (
                <div className="pt-32"><ErrorPanel title="Calendar unavailable" /></div>
            ) : (
                <CalendarView
                    key={preview ? NEXT_SEASON : CURRENT_SEASON}
                    season={preview ? NEXT_SEASON : CURRENT_SEASON}
                    seasons={next.data.length ? [CURRENT_SEASON, NEXT_SEASON] : [CURRENT_SEASON]}
                    races={races}
                    source={source}
                    serverNow={now.getTime()}
                />
            )}
        </main>
    );
}
