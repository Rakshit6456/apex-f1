"use client";
import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white flex flex-col items-center justify-center text-center gap-6 px-6">
            <h1 className="text-5xl md:text-7xl font-black uppercase italic font-condensed">Red <span className="text-[#FF1801]">Flag</span></h1>
            <p role="alert" className="text-gray-400 max-w-md">Something went wrong while loading this page.</p>
            <div className="flex flex-wrap justify-center gap-4">
                <button onClick={reset} className="bg-[#B90E0A] hover:bg-[#FF1801] px-8 py-3 rounded-sm text-sm font-bold uppercase tracking-[0.2em] font-condensed cursor-pointer">Try again</button>
                <Link href="/" className="border border-white/20 hover:bg-white/10 px-8 py-3 rounded-sm text-sm font-bold uppercase tracking-[0.2em] font-condensed">Home</Link>
            </div>
        </main>
    );
}
