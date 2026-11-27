"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Navbar from '../components/Navbar';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import { getDriversForSeason, getDriverComparisonStats } from '../utils/f1Api';
import './head-to-head.css';

const years = Array.from({ length: 2026 - 2005 + 1 }, (_, i) => (2026 - i).toString());

export default function HeadToHead() {
    const [selectedYear, setSelectedYear] = useState('2026');
    const [loading, setLoading] = useState(false);
    const [drivers, setDrivers] = useState([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [modalSlot, setModalSlot] = useState(1); // 1 or 2
    const [searchQuery, setSearchQuery] = useState('');

    const [driver1, setDriver1] = useState(null);
    const [driver2, setDriver2] = useState(null);
    const [stats1, setStats1] = useState(null);
    const [stats2, setStats2] = useState(null);

    // Fetch all drivers when year changes
    useEffect(() => {
        const fetchDrivers = async () => {
            const data = await getDriversForSeason(selectedYear);
            setDrivers(data);
            // Reset drivers when year changes to force re-selection
            setDriver1(null);
            setDriver2(null);
            setStats1(null);
            setStats2(null);
        };
        fetchDrivers();
    }, [selectedYear]);

    // Fetch stats when drivers change
    useEffect(() => {
        let cancelled = false; // ignore replies for a driver that is no longer selected
        const fetchStats = async () => {
            if (driver1) {
                setLoading(true);
                const s1 = await getDriverComparisonStats(selectedYear, driver1.driverId);
                if (!cancelled) setStats1(s1);
                setLoading(false);
            }
        };
        fetchStats();
        return () => { cancelled = true; };
    }, [driver1, selectedYear]);

    useEffect(() => {
        let cancelled = false; // ignore replies for a driver that is no longer selected
        const fetchStats = async () => {
            if (driver2) {
                setLoading(true);
                const s2 = await getDriverComparisonStats(selectedYear, driver2.driverId);
                if (!cancelled) setStats2(s2);
                setLoading(false);
            }
        };
        fetchStats();
        return () => { cancelled = true; };
    }, [driver2, selectedYear]);

    const filteredDrivers = useMemo(() => {
        if (!Array.isArray(drivers)) return [];
        return drivers.filter(d => {
            if (!d) return false;
            const fullName = `${d.givenName || ''} ${d.familyName || ''}`.toLowerCase();
            const nationality = (d.nationality || '').toLowerCase();
            const query = (searchQuery || '').toLowerCase();
            return fullName.includes(query) || nationality.includes(query);
        });
    }, [drivers, searchQuery]);

    const openModal = (slot) => {
        setModalSlot(slot);
        setModalOpen(true);
        setSearchQuery('');
    };

    const selectDriver = (driver) => {
        // Clear the old figures so they are never shown under the new name.
        if (modalSlot === 1 && driver.driverId !== driver1?.driverId) {
            setDriver1(driver);
            setStats1(null);
        } else if (modalSlot === 2 && driver.driverId !== driver2?.driverId) {
            setDriver2(driver);
            setStats2(null);
        }
        setModalOpen(false);
    };

    const getWinner = (val1, val2, lowIsBetter = false) => {
        if (!val1 || !val2 || val1 === val2 || val1 === 'N/A' || val2 === 'N/A') return '';

        const v1 = parseFloat(val1);
        const v2 = parseFloat(val2);

        if (lowIsBetter) {
            return v1 < v2 ? 'v1' : 'v2';
        }
        return v1 > v2 ? 'v1' : 'v2';
    };

    const pointGap = stats1 && stats2 ? Math.abs(parseFloat(stats1.points) - parseFloat(stats2.points)) : '—';

    return (
        <main className="head-to-head">
            <Navbar />
            <PageWrapper>
                <PageHeader
                    title="Head to"
                    subtitle="Head"
                    eyebrow="Driver Comparison Tool"
                    watermark="VS"
                    description="Compare any two drivers across all races. See who's faster in qualifying, who finishes ahead more often, and how they stack up in every stat that matters."
                >
                    <div className="year-selector">
                        <div className="year-label">SELECT SEASON</div>
                        <select
                            className="year-select"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                        >
                            {years.map(y => (
                                <option key={y} value={y}>{y} SEASON</option>
                            ))}
                        </select>
                    </div>
                </PageHeader>

            {/* DRIVER SELECTOR */}
            <section className="driver-selector fade-up container-custom px-6 md:px-12">
                <div className="selector-box" onClick={() => openModal(1)}>
                    <div className="selector-label">DRIVER 1</div>
                    <div className="selector-driver">
                        <div className="selector-num bg-[#FF1801]/10 text-[#FF1801]">
                            {driver1 ? stats1?.number || '?' : '?'}
                        </div>
                        <div className="selector-driver-info">
                            <div className="selector-driver-name">
                                {driver1 ? (driver1.familyName || '').toUpperCase() : 'SELECT DRIVER'}
                            </div>
                            <div className="selector-team">
                                {driver1 ? `${stats1?.team || 'Loading...'} · ${driver1.nationality}` : 'Click to choose'}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="selector-vs">VS</div>

                <div className="selector-box" onClick={() => openModal(2)}>
                    <div className="selector-label">DRIVER 2</div>
                    <div className="selector-driver">
                        <div className="selector-num bg-[#FF1801]/10 text-[#FF1801]">
                            {driver2 ? stats2?.number || '?' : '?'}
                        </div>
                        <div className="selector-driver-info">
                            <div className="selector-driver-name">
                                {driver2 ? (driver2.familyName || '').toUpperCase() : 'SELECT DRIVER'}
                            </div>
                            <div className="selector-team">
                                {driver2 ? `${stats2?.team || 'Loading...'} · ${driver2.nationality}` : 'Click to choose'}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* MAIN COMPARISON */}
            {driver1 && driver2 && (
                <section className="comparison-section px-6 md:px-12 pb-24">
                    <div className="comparison-header fade-up">
                        <div className="driver-header-side">
                            <div className="ghost-num text-[#FF1801]">{stats1?.number}</div>
                            <div className="driver-firstname">{driver1.givenName}</div>
                            <div className="driver-lastname text-[#FF1801]">{driver1.familyName}</div>
                            <div className="driver-team-tag text-[#FF1801]">{stats1?.team} · #{stats1?.number}</div>
                            <div className={`driver-pts ${getWinner(stats1?.points, stats2?.points) === 'v1' ? 'text-[#FFD700]' : 'text-white'}`}>
                                {stats1?.points}
                            </div>
                            <div className="driver-pts-label">CHAMPIONSHIP POINTS</div>
                        </div>

                        <div className="vs-center">
                            <div className="vs-text">VS</div>
                            <div className="gap-badge">
                                <div className="gap-num text-[#FF1801]">{pointGap}</div>
                                <div className="gap-label">PT GAP</div>
                            </div>
                        </div>

                        <div className="driver-header-side right">
                            <div className="ghost-num text-[#FF1801]">{stats2?.number}</div>
                            <div className="driver-firstname">{driver2.givenName}</div>
                            <div className="driver-lastname text-[#FF1801]">{driver2.familyName}</div>
                            <div className="driver-team-tag text-[#FF1801]">{stats2?.team} · #{stats2?.number}</div>
                            <div className={`driver-pts ${getWinner(stats1?.points, stats2?.points) === 'v2' ? 'text-[#FFD700]' : 'text-white'}`}>
                                {stats2?.points}
                            </div>
                            <div className="driver-pts-label">CHAMPIONSHIP POINTS</div>
                        </div>
                    </div>

                    <div className="stats-comparison fade-up">
                        <StatRow
                            label="RACE WINS"
                            val1={stats1?.wins}
                            val2={stats2?.wins}
                            winner={getWinner(stats1?.wins, stats2?.wins)}
                        />
                        <StatRow
                            label="PODIUMS"
                            val1={stats1?.podiums}
                            val2={stats2?.podiums}
                            winner={getWinner(stats1?.podiums, stats2?.podiums)}
                        />
                        <StatRow
                            label="POLE POSITIONS"
                            val1={stats1?.poles}
                            val2={stats2?.poles}
                            winner={getWinner(stats1?.poles, stats2?.poles)}
                        />
                        <StatRow
                            label="FASTEST LAPS"
                            val1={stats1?.fastestLaps}
                            val2={stats2?.fastestLaps}
                            winner={getWinner(stats1?.fastestLaps, stats2?.fastestLaps)}
                        />
                        <StatRow
                            label="POS"
                            val1={stats1?.position}
                            val2={stats2?.position}
                            winner={getWinner(stats1?.position, stats2?.position, true)}
                        />
                    </div>
                </section>
            )}

            {/* DRIVER SELECTION MODAL */}
            {modalOpen && (
                <div className="modal-overlay" onClick={() => setModalOpen(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">SELECT <span>DRIVER</span></h2>
                            <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
                        </div>
                        <div className="modal-search">
                            <input
                                type="text"
                                className="search-input"
                                placeholder="Search driver name or nationality..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="modal-body">
                            <div className="drivers-grid">
                                {filteredDrivers.map(d => (
                                    <div
                                        key={d.driverId}
                                        className="driver-option"
                                        onClick={() => selectDriver(d)}
                                    >
                                        <div className="driver-option-num bg-[#FF1801]/10 text-[#FF1801]">
                                            {d.permanentNumber || '??'}
                                        </div>
                                        <div className="driver-option-info">
                                            <div className="driver-option-name">
                                                {d.givenName || ''} {(d.familyName || '').toUpperCase()}
                                            </div>
                                            <div className="driver-option-team">
                                                {d.nationality || 'N/A'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            </PageWrapper>

            {loading && (
                <div className="fixed bottom-10 right-10 bg-[#FF1801] text-white px-6 py-3 rounded-full font-bold shadow-2xl z-[100] animate-pulse">
                    FETCHING DATA...
                </div>
            )}
        </main>
    );
}

function StatRow({ label, val1, val2, winner }) {
    // Parsing values for bars
    const v1 = parseFloat(val1 || 0);
    const v2 = parseFloat(val2 || 0);
    const total = v1 + v2 === 0 ? 1 : v1 + v2;
    const p1 = (v1 / total) * 100;
    const p2 = (v2 / total) * 100;

    return (
        <div className="flex flex-col border-b border-white/5 last:border-0 group">
            <div className="stat-row border-none">
                <div className={`stat-val ${winner === 'v1' ? 'winner' : 'loser'}`}>
                    {val1 ?? '—'}
                </div>
                <div className="stat-label-cell">
                    <div className="stat-label uppercase font-mono text-[9px] tracking-widest text-gray-500 group-hover:text-[#FF1801] transition-colors">{label}</div>
                </div>
                <div className={`stat-val right ${winner === 'v2' ? 'winner' : 'loser'}`}>
                    {val2 ?? '—'}
                </div>
            </div>

            {/* Visual Bars */}
            {label !== "POS" && (
                <div className="flex h-1 px-12 md:px-36 mb-6 gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                    <div className="flex-1 flex justify-end">
                        <div
                            className={`h-full transition-all duration-1000 ease-out rounded-l-full ${winner === 'v1' ? 'bg-[#FFD700]' : 'bg-white/10'}`}
                            style={{ width: `${p1}%`, minWidth: '4px' }}
                        />
                    </div>
                    <div className="w-[1px] bg-white/20 h-full" />
                    <div className="flex-1 flex justify-start">
                        <div
                            className={`h-full transition-all duration-1000 ease-out rounded-r-full ${winner === 'v2' ? 'bg-[#FFD700]' : 'bg-white/10'}`}
                            style={{ width: `${p2}%`, minWidth: '4px' }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
