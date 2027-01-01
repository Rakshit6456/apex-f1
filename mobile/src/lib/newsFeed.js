// Pure RSS parsing for the News screen, ported from the website's app/lib/news.js.
export const FEEDS = [
  { name: 'Motorsport.com', url: 'https://www.motorsport.com/rss/f1/news/' },
  {
    name: 'The Race',
    url: 'https://www.the-race.com/rss/',
    // This feed covers MotoGP and other series too.
    keep: article => article.categories.includes('Formula 1'),
  },
  {
    name: 'BBC Sport',
    url: 'https://feeds.bbci.co.uk/sport/formula1/rss.xml',
    keep: article => article.link.includes('formula1'),
  },
];

// A cap per source, so the busiest site does not push the others out.
const PER_SOURCE = 8;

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

const readImage = (item) => {
  const url = decode(item.match(/<(?:media:thumbnail|media:content|enclosure)[^>]+url="([^"]+)"/)?.[1] || '');
  // The BBC links a tiny thumbnail; the same address serves larger sizes.
  return url.startsWith('https://') ? url.replace(/\/standard\/\d+\//, '/standard/800/') : null;
};

// Drops the "Keep reading" link some feeds end with, then any other markup.
const readText = (html) => decode(html.replace(/<a class=['"]more['"][\s\S]*?<\/a>/g, '').replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ')
  .trim();

export const newestFirst = (a, b) => b.published - a.published;

export const parseFeed = (xml, feed) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
  .map(([, item]) => ({
    source: feed.name,
    title: decode(readTag(item, 'title')),
    description: readText(readTag(item, 'description')),
    link: decode(readTag(item, 'link')),
    published: Date.parse(readTag(item, 'pubDate')) || 0,
    categories: [...item.matchAll(/<category[^>]*>[\s\S]*?<\/category>/g)].map(([tag]) => decode(readTag(tag, 'category'))),
    image: readImage(item),
  }))
  .filter(article => article.title && article.link.startsWith('https://') && (!feed.keep || feed.keep(article)))
  .sort(newestFirst)
  .slice(0, PER_SOURCE);

export const timeAgo = (published, now = Date.now()) => {
  if (!published) return '';
  const minutes = Math.max(0, Math.round((now - published) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
};
