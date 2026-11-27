import 'server-only';

// Shared fetching for the upstream APIs: caching, a timeout, a few retries and
// a cap on parallel requests so a cold cache does not trip rate limits.

const TIMEOUT_MS = 6000;
const MAX_PARALLEL = 3;

let active = 0;
const waiting = [];

const acquire = () => new Promise(resolve => {
    if (active < MAX_PARALLEL) {
        active++;
        resolve();
    } else {
        waiting.push(resolve);
    }
});

const release = () => {
    const next = waiting.shift();
    if (next) next();
    else active--;
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export class UpstreamError extends Error {
    constructor(url, reason, status) {
        super(`${url} failed: ${reason}`);
        this.name = 'UpstreamError';
        this.status = status;
    }
}

// Only successful responses are stored by Next's data cache. Once an entry exists it
// keeps being served while it revalidates, even if the upstream API is down.
export async function request(url, { revalidate, headers, method } = {}) {
    let failures = 0;
    let throttled = 0;

    for (;;) {
        let status;
        let reason;
        await acquire();
        try {
            const res = await fetch(url, {
                method,
                headers,
                signal: AbortSignal.timeout(TIMEOUT_MS),
                ...(revalidate ? { next: { revalidate } } : { cache: 'no-store' }),
            });
            if (res.ok) {
                // Read the body inside the try so a dropped connection is retried too.
                const body = method === 'HEAD' ? null : await res.text();
                return { body, headers: res.headers };
            }
            status = res.status;
            reason = `HTTP ${status}`;
        } catch (error) {
            reason = error.name === 'TimeoutError' ? 'timed out' : error.message;
        } finally {
            release();
        }

        // Jolpi's CDN answers bursts with 403 as well as 429.
        if (status === 429 || status === 403) {
            if (++throttled > 3) throw new UpstreamError(url, reason, status);
            await sleep(throttled * 1000);
        } else if (!status || status >= 500) {
            if (++failures > 1) throw new UpstreamError(url, reason, status);
            await sleep(500);
        } else {
            throw new UpstreamError(url, reason, status);
        }
    }
}

export async function requestJson(url, options) {
    const { body } = await request(url, options);
    try {
        return JSON.parse(body);
    } catch {
        throw new UpstreamError(url, 'response was not JSON');
    }
}
