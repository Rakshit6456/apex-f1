"use client";
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCw } from 'lucide-react';

// Re-runs the server render, which asks the upstream API again.
export default function RetryButton({ className = '' }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    return (
        <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => router.refresh())}
            className={`inline-flex items-center gap-2 border border-white/20 rounded-sm px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] font-condensed text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer ${className}`}
        >
            <RotateCw size={12} className={pending ? 'animate-spin' : ''} />
            {pending ? 'Retrying' : 'Try again'}
        </button>
    );
}
