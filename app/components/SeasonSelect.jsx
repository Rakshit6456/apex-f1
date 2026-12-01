"use client";
import { useId, useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Select from './Select';
import { SEASONS } from '../lib/season';

const OPTIONS = SEASONS.map(year => ({ value: year, label: String(year) }));

// Changing season navigates to `${path}?season=YYYY`, which renders on the server.
// `params` are other query values the page needs to keep.
export default function SeasonSelect({ path, season, params }) {
    const router = useRouter();
    const labelId = useId();
    const [pending, startTransition] = useTransition();
    // Shows the picked year straight away, while the new page is still loading.
    const [shown, setShown] = useOptimistic(season);

    return (
        <div className="inline-flex flex-wrap items-center gap-3">
            <span id={labelId} className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">Season</span>
            <Select
                aria-labelledby={labelId}
                value={shown}
                options={OPTIONS}
                disabled={pending}
                onChange={(next) => startTransition(() => {
                    setShown(next);
                    router.push(`${path}?${new URLSearchParams({ ...params, season: next })}`, { scroll: false });
                })}
                className="w-28 px-4 py-2 text-lg tabular-nums"
            />
            {pending && <span role="status" className="text-xs text-[#FF1801] animate-pulse uppercase tracking-widest">Loading</span>}
        </div>
    );
}
