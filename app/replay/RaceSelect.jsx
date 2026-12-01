"use client";
import { useId, useOptimistic, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Select from '../components/Select';

export default function RaceSelect({ races, round }) {
    const router = useRouter();
    const labelId = useId();
    const [pending, startTransition] = useTransition();
    const [shown, setShown] = useOptimistic(round);

    return (
        <div className="inline-flex max-w-full flex-wrap items-center gap-3">
            <span id={labelId} className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-500">Race</span>
            <Select
                aria-labelledby={labelId}
                value={shown}
                options={races.map(race => ({ value: race.round, label: `R${race.round} · ${race.raceName}` }))}
                disabled={pending}
                onChange={(next) => startTransition(() => {
                    setShown(next);
                    router.push(`/replay?round=${next}`, { scroll: false });
                })}
                className="w-72 max-w-full px-3 py-2 text-lg"
            />
            {pending && <span role="status" className="text-xs text-[#FF1801] animate-pulse uppercase tracking-widest">Loading</span>}
        </div>
    );
}
