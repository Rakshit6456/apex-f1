import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

// The preview card shown when a link to the site is shared.
export const alt = 'Apex F1: your pit wall, anywhere';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
    const car = await readFile(join(process.cwd(), 'public/images/car2.png'), 'base64');

    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', background: '#0A0A0A', color: '#fff', padding: 70 }}>
                <div style={{ display: 'flex', flexDirection: 'column', width: 520 }}>
                    <div style={{ display: 'flex', fontSize: 56, fontWeight: 700 }}>
                        <span style={{ color: '#FF1801' }}>AP</span>EX
                    </div>
                    <div style={{ marginTop: 36, fontSize: 72, lineHeight: 1.05 }}>Your pit wall.</div>
                    <div style={{ fontSize: 72, lineHeight: 1.05, color: '#FF1801' }}>Anywhere.</div>
                    <div style={{ marginTop: 28, fontSize: 28, color: '#9ca3af' }}>F1 standings, results and race replays</div>
                </div>
                <img src={`data:image/png;base64,${car}`} alt="" width={540} height={304} />
            </div>
        ),
        size,
    );
}
