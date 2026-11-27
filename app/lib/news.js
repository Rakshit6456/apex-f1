import 'server-only';
import { request } from './http';

const FEED_URL = process.env.NEWS_FEED_URL || 'https://feeds.bbci.co.uk/sport/formula1/rss.xml';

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

const parseFeed = (xml) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const image = item.match(/media:thumbnail[^>]+url="([^"]+)"/)?.[1]
        || item.match(/<enclosure[^>]+url="([^"]+)"/)?.[1]
        || null;
    return {
        title: decode(readTag(item, 'title')),
        description: decode(readTag(item, 'description').replace(/<[^>]+>/g, '')),
        link: readTag(item, 'link'),
        pubDate: readTag(item, 'pubDate'),
        category: decode(readTag(item, 'category')) || 'Formula 1',
        image: image?.replace(/\/standard\/\d+\//, '/standard/1024/') || null,
    };
}).filter(article => article.title && article.link.startsWith('https://') && article.link.includes('formula1'));

export async function getNews() {
    try {
        const { body } = await request(FEED_URL, {
            revalidate: 1800,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; ApexF1/1.0)',
                'Accept': 'application/rss+xml, application/xml, text/xml',
            },
        });
        const articles = parseFeed(body).slice(0, 15);
        if (articles.length === 0) throw new Error('feed had no articles');
        return { data: articles, source: 'live' };
    } catch (error) {
        console.error(`[news] ${error.message}`);
        return { data: [], source: 'unavailable' };
    }
}
