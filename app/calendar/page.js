import { connection } from 'next/server';
import CalendarView from './CalendarView';
import { ErrorPanel } from '../components/DataStates';
import { getSchedule } from '../lib/data';
import { CURRENT_SEASON } from '../lib/season';

export const metadata = { title: 'Race Calendar' };

export default async function CalendarPage() {
    await connection(); // countdown and finished races depend on the current time
    const { data: races, source } = await getSchedule(CURRENT_SEASON);
    const now = new Date();

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801] selection:text-white pb-20">
            {races.length === 0 ? (
                <div className="pt-32"><ErrorPanel title="Calendar unavailable" /></div>
            ) : (
                <CalendarView races={races} source={source} serverNow={now.getTime()} />
            )}
        </main>
    );
}
