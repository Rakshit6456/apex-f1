"use client";
import { useState } from 'react';

const SIZE = 'w-8 h-8 md:w-10 md:h-10 rounded-full flex-shrink-0';

export function DriverAvatar({ driver, headshotUrl }) {
    const [imgFailed, setImgFailed] = useState(false);

    if (headshotUrl && !imgFailed) {
        return (
            // eslint-disable-next-line @next/next/no-img-element -- small remote avatar with its own fallback
            <img
                src={headshotUrl}
                alt=""
                onError={() => setImgFailed(true)}
                className={`${SIZE} object-cover bg-white/5 border border-white/10`}
            />
        );
    }

    return (
        <div aria-hidden="true" className={`${SIZE} bg-[#FF1801]/10 text-[#FF1801] flex items-center justify-center text-xs font-bold font-condensed`}>
            {driver.permanentNumber || driver.code || '?'}
        </div>
    );
}

export function ConstructorLogo({ teamName, logo }) {
    const [imgFailed, setImgFailed] = useState(false);

    if (logo && !imgFailed) {
        return (
            // eslint-disable-next-line @next/next/no-img-element -- mixed local and remote logos with their own fallback
            <img
                src={logo.url}
                alt=""
                onError={() => setImgFailed(true)}
                className={`${SIZE} border border-white/10 ${logo.fit === 'cover' ? 'object-cover' : 'object-contain bg-white p-1.5'}`}
            />
        );
    }

    return (
        <div aria-hidden="true" className={`${SIZE} bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-bold font-condensed text-gray-400`}>
            {(teamName || '?').slice(0, 3).toUpperCase()}
        </div>
    );
}
