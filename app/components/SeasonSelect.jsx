"use client";
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SEASONS } from '../lib/season';

// Changing season navigates to `${path}?season=YYYY`, which renders on the server.
export default function SeasonSelect({ path, season, className }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    return (
        <label className="inline-flex flex-wrap items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">Season</span>
            <select
                key={season}
                defaultValue={season}
                disabled={pending}
                onChange={(e) => {
                    const next = e.target.value;
                    startTransition(() => router.push(`${path}?season=${next}`, { scroll: false }));
                }}
                className={className || 'bg-[#1A1A1A] border border-white/10 rounded-sm px-4 py-2 text-white font-condensed font-bold text-lg cursor-pointer disabled:opacity-50'}
            >
                {SEASONS.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
            {pending && <span role="status" className="text-xs text-[#FF1801] animate-pulse uppercase tracking-widest">Loading</span>}
        </label>
    );
}
