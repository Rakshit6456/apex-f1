"use client";
import { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Info } from 'lucide-react';

// The chosen drivers live in the URL, so a comparison can be shared as a link.
export default function DriverPicker({ season, drivers, selected, details = [] }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [slot, setSlot] = useState(null); // 0 or 1 while the dialog is open
    const [query, setQuery] = useState('');
    const [notice, setNotice] = useState(null); // { text, id } for the popup

    // The popup clears itself; a repeat click gets a new id, which restarts the wait.
    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 2500);
        return () => clearTimeout(timer);
    }, [notice]);

    useEffect(() => {
        if (slot === null) return;
        const onKey = (e) => { if (e.key === 'Escape') setSlot(null); };
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [slot]);

    const openDialog = (index) => {
        setSlot(index);
        setQuery('');
        setNotice(null);
    };

    const choose = (driver) => {
        if (driver.driverId === selected[1 - slot]?.driverId) {
            const text = `${driver.givenName} ${driver.familyName} is already driver ${2 - slot}`;
            setNotice(previous => ({ text, id: (previous?.id || 0) + 1 }));
            return;
        }
        const ids = selected.map(d => d?.driverId);
        ids[slot] = driver.driverId;
        const params = new URLSearchParams({ season });
        if (ids[0]) params.set('d1', ids[0]);
        if (ids[1]) params.set('d2', ids[1]);
        setSlot(null);
        startTransition(() => router.push(`/head-to-head?${params}`, { scroll: false }));
    };

    // The driver in the other slot cannot be picked again.
    const taken = slot === null ? null : selected[1 - slot]?.driverId;
    const needle = query.trim().toLowerCase();
    const matches = drivers.filter(d =>
        `${d.givenName} ${d.familyName} ${d.nationality}`.toLowerCase().includes(needle)
    );

    return (
        <>
            <section className="driver-selector" aria-busy={pending}>
                {[0, 1].map(index => {
                    const driver = selected[index];
                    const info = details[index];
                    return (
                        <button
                            type="button"
                            key={index}
                            className="selector-box"
                            style={{ order: index === 0 ? 0 : 2 }}
                            onClick={() => openDialog(index)}
                        >
                            <span className="selector-label">DRIVER {index + 1}</span>
                            <span className="selector-driver">
                                <span className="selector-num bg-[#FF1801]/10 text-[#FF1801]">
                                    {info?.number || driver?.permanentNumber || '?'}
                                </span>
                                <span className="selector-driver-info">
                                    <span className="selector-driver-name">{driver ? driver.familyName.toUpperCase() : 'SELECT DRIVER'}</span>
                                    <span className="selector-team">
                                        {driver ? [info?.team, driver.nationality].filter(Boolean).join(' · ') : 'Click to choose'}
                                    </span>
                                </span>
                            </span>
                        </button>
                    );
                })}
                <div className="selector-vs" style={{ order: 1 }}>VS</div>
            </section>

            {pending && (
                <div role="status" className="fixed bottom-4 right-4 md:bottom-10 md:right-10 bg-[#FF1801] text-white px-6 py-3 rounded-full font-bold shadow-2xl z-[100] animate-pulse">
                    FETCHING DATA...
                </div>
            )}

            {slot !== null && (
                <div className="modal-overlay" onClick={() => setSlot(null)}>
                    <div className="modal" role="dialog" aria-modal="true" aria-label="Select driver" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">SELECT <span>DRIVER</span></h2>
                            <button type="button" className="modal-close" aria-label="Close" onClick={() => setSlot(null)}>×</button>
                        </div>
                        <div className="modal-search">
                            <input
                                type="search"
                                className="search-input"
                                aria-label="Search drivers"
                                placeholder="Search driver name or nationality..."
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="modal-body">
                            <div className="drivers-grid">
                                {matches.map(d => (
                                    <button type="button" key={d.driverId} className="driver-option" aria-disabled={d.driverId === taken} onClick={() => choose(d)}>
                                        <span className="driver-option-num bg-[#FF1801]/10 text-[#FF1801]">{d.permanentNumber || '??'}</span>
                                        <span className="driver-option-info">
                                            <span className="driver-option-name">{d.givenName} {d.familyName.toUpperCase()}</span>
                                            <span className="driver-option-team">
                                                {d.driverId === taken ? `Already driver ${2 - slot}` : d.nationality || 'N/A'}
                                            </span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                            {matches.length === 0 && <p className="text-sm text-gray-500 py-6 text-center">No drivers match that search.</p>}
                        </div>
                    </div>

                    {/* Always present while the dialog is open, so screen readers announce changes */}
                    <div role="status" className="toast-area">
                        {notice && (
                            <div key={notice.id} className="toast">
                                <Info size={16} className="shrink-0 text-[#FF1801]" />
                                {notice.text}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
