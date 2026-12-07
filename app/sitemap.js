import { SITE_URL } from './lib/site';

const PAGES = ['', '/calendar', '/results', '/standings', '/championship', '/replay', '/head-to-head', '/news'];

export default function sitemap() {
    return PAGES.map(path => ({ url: `${SITE_URL}${path}` }));
}
