import { NextResponse } from 'next/server';
import { getCircuitInsights } from '../../../lib/data';

export async function GET(request, { params }) {
    const { circuitId } = await params;
    // The id becomes part of an upstream URL.
    if (!/^[a-z0-9_]{1,40}$/i.test(circuitId)) {
        return NextResponse.json({ error: 'Unknown circuit' }, { status: 400 });
    }

    const { data, source } = await getCircuitInsights(circuitId);
    if (source === 'unavailable') {
        return NextResponse.json({ error: 'Circuit history is unavailable' }, { status: 502 });
    }
    return NextResponse.json(data);
}
