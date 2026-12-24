import 'server-only';
import { request } from './http';

// `imageHost` must also be allowed in next.config.mjs: next/image throws on any other host.
const FEEDS = process.env.NEWS_FEED_URL
    ? [{ name: 'News', url: process.env.NEWS_FEED_URL }]
    : [
        {
            name: 'Motorsport.com',
            url: 'https://www.motorsport.com/rss/f1/news/',
            imageHost: /^cdn-\d+\.motorsport\.com$/,
        },
        {
            name: 'The Race',
            url: 'https://www.the-race.com/rss/',
            imageHost: /^storage\.ghost\.io$/,
            // This feed covers MotoGP and other series too.
            keep: article => article.categories.includes('Formula 1'),
        },
        {
            name: 'BBC Sport',
            url: 'https://feeds.bbci.co.uk/sport/formula1/rss.xml',
            imageHost: /^(ichef|news\.files)\.bbci\.co\.uk$/,
            keep: article => article.link.includes('formula1'),
        },
    ];

// A cap per source, so the busiest site does not push the others out.
const PER_SOURCE = 8;
// One featured story and full rows of three.
const TOTAL = 22;
// A slow site is left out rather than holding up the page.
const DEADLINE_MS = 5000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (text) => text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? match;
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return point <= 0x10ffff ? String.fromCodePoint(point) : match;
});

const readTag = (item, tag) => {
    const raw = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] || '';
    const cdata = raw.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
    return (cdata ? cdata[1] : raw).trim();
};

const readImage = (item, allowed) => {
    const url = decode(item.match(/<(?:media:thumbnail|media:content|enclosure)[^>]+url="([^"]+)"/)?.[1] || '');
    if (!allowed || !URL.canParse(url)) return null;
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && allowed.test(hostname) ? url.replace(/\/standard\/\d+\//, '/standard/1024/') : null;
};

// Drops the "Keep reading" link some feeds end with, then any other markup.
const readText = (html) => decode(html.replace(/<a class=['"]more['"][\s\S]*?<\/a>/g, '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const parseFeed = (xml, feed) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => ({
        source: feed.name,
        title: decode(readTag(item, 'title')),
        description: readText(readTag(item, 'description')),
        link: decode(readTag(item, 'link')),
        pubDate: readTag(item, 'pubDate'),
        categories: [...item.matchAll(/<category[^>]*>[\s\S]*?<\/category>/g)].map(([tag]) => decode(readTag(tag, 'category'))),
        image: readImage(item, feed.imageHost),
    }))
    .filter(article => article.title && article.link.startsWith('https://') && (!feed.keep || feed.keep(article)));

const newestFirst = (a, b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0);

async function loadFeed(feed) {
    try {
        const { body } = await Promise.race([
            request(feed.url, {
                revalidate: 1800,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; ApexF1/1.0)',
                    'Accept': 'application/rss+xml, application/xml, text/xml',
                },
            }),
            new Promise((_, reject) => setTimeout(reject, DEADLINE_MS, new Error('took too long'))),
        ]);
        const articles = parseFeed(body, feed).sort(newestFirst).slice(0, PER_SOURCE);
        if (articles.length === 0) throw new Error('feed had no articles');
        return articles;
    } catch (error) {
        console.error(`[news] ${feed.name}: ${error.message}`);
        return [];
    }
}

// Every source that answers, merged newest first. One failing does not affect the rest.
export async function getNews() {
    const articles = (await Promise.all(FEEDS.map(loadFeed))).flat().sort(newestFirst).slice(0, TOTAL);
    return { data: articles, source: articles.length > 0 ? 'live' : 'unavailable' };
}
