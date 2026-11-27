import { AlertTriangle, CloudOff } from 'lucide-react';
import RetryButton from './RetryButton';

// Shown when a page is rendering the saved copy because the live API failed.
export function SnapshotNotice({ source, round, what = 'data' }) {
    if (source !== 'snapshot') return null;
    return (
        <div role="status" className="mx-4 md:mx-12 my-4 flex flex-col sm:flex-row items-center justify-between gap-3 border border-[#FFCC00]/40 bg-[#FFCC00]/5 rounded-sm px-4 py-3">
            <p className="flex items-center gap-3 text-sm text-[#FFCC00]">
                <AlertTriangle size={16} className="shrink-0" />
                Live data is unavailable. Showing saved {what}{round ? ` from after round ${round}` : ''}, which may be out of date.
            </p>
            <RetryButton />
        </div>
    );
}

// Shown when there is nothing at all to display.
export function ErrorPanel({ title = 'Data unavailable', message = 'The data service did not respond. Please try again in a moment.' }) {
    return (
        <div role="alert" className="mx-4 md:mx-12 my-10 flex flex-col items-center text-center gap-4 border border-[#FF1801]/30 bg-[#FF1801]/5 rounded-sm px-6 py-12">
            <CloudOff size={32} className="text-[#FF1801]" />
            <h2 className="text-2xl font-black uppercase italic font-condensed text-white">{title}</h2>
            <p className="text-sm text-gray-400 max-w-md">{message}</p>
            <RetryButton />
        </div>
    );
}

export function EmptyPanel({ title, message }) {
    return (
        <div className="mx-4 md:mx-12 my-10 flex flex-col items-center text-center gap-3 px-6 py-16">
            <div className="text-5xl" aria-hidden="true">🏁</div>
            <h2 className="text-3xl font-black uppercase italic font-condensed text-white">{title}</h2>
            <p className="text-sm text-gray-500 max-w-md">{message}</p>
        </div>
    );
}

export function Spinner({ label = 'Loading' }) {
    return (
        <div role="status" className="flex justify-center items-center py-24">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FF1801]"></div>
            <span className="sr-only">{label}</span>
        </div>
    );
}
