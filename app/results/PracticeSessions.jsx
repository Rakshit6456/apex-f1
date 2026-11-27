import { getPracticeResults } from '../lib/openf1';

export default async function PracticeSessions({ season, race }) {
    const { data: sessions, source } = await getPracticeResults(season, race);

    if (source === 'unavailable') {
        return (
            <p role="status" className="mx-4 md:mx-12 my-8 border border-white/10 rounded-sm px-4 py-4 text-sm text-gray-500">
                Practice times are unavailable right now. The OpenF1 service limits free access while a session is live.
            </p>
        );
    }
    if (sessions.length === 0) return null;

    return (
        <section className="results-section">
            <div className="section-header">
                <h2 className="section-title">PRACTICE <span>SESSIONS</span></h2>
            </div>
            <div className="practice-grid fade-up">
                {sessions.map(session => (
                    <div key={session.name} className="stat-card">
                        <div className="stat-card-label">{session.name} (Top 3)</div>
                        <table className="results-table practice-table">
                            <thead>
                                <tr>
                                    <th>POS</th>
                                    <th>DRIVER</th>
                                    <th>TIME</th>
                                </tr>
                            </thead>
                            <tbody>
                                {session.top.map(r => (
                                    <tr key={r.number}>
                                        <td><div className="r-pos">{r.position}</div></td>
                                        <td>
                                            <div className="r-driver">
                                                <div className="r-driver-info">
                                                    <div className="r-driver-name">{r.name}</div>
                                                    <div className="r-driver-team" style={{ color: r.color }}>{r.team}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td><div className="r-time">{r.time}</div></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </div>
        </section>
    );
}
