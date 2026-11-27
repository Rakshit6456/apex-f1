"use client";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AutoRefresh({ minutes }) {
    const router = useRouter();

    useEffect(() => {
        const timer = setInterval(() => router.refresh(), minutes * 60 * 1000);
        return () => clearInterval(timer);
    }, [router, minutes]);

    return null;
}
