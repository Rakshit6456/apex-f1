"use client";
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function RaceSelect({ races, round }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    return (
        <label className="inline-flex flex-wrap items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">Race</span>
            <select
                key={round}
                defaultValue={round}
                disabled={pending}
                onChange={(e) => {
                    const next = e.target.value;
                    startTransition(() => router.push(`/replay?round=${next}`, { scroll: false }));
                }}
                className="max-w-full bg-[#1A1A1A] border border-white/10 rounded-sm px-3 py-2 text-white font-condensed font-bold text-lg cursor-pointer disabled:opacity-50"
            >
                {races.map(race => <option key={race.round} value={race.round}>R{race.round} · {race.raceName}</option>)}
            </select>
            {pending && <span role="status" className="text-xs text-[#FF1801] animate-pulse uppercase tracking-widest">Loading</span>}
        </label>
    );
}
