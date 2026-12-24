import { connection } from 'next/server';
import { Rss } from 'lucide-react';
import AutoRefresh from './AutoRefresh';
import { FeaturedCard, NewsCard } from './NewsCards';
import PageHeader from '../components/PageHeader';
import PageWrapper from '../components/PageWrapper';
import { ErrorPanel } from '../components/DataStates';
import { getNews } from '../lib/news';

export const metadata = { title: 'Latest News' };

// Formatted on the server so the browser never disagrees about the current time.
function formatAge(pubDate) {
    const date = new Date(pubDate);
    if (Number.isNaN(date.getTime())) return '';
    const hours = Math.floor((new Date() - date) / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export default async function NewsPage() {
    await connection(); // the feed is cached for 30 minutes, the page is not
    const { data, source } = await getNews();
    const articles = data.map(article => ({ ...article, age: formatAge(article.pubDate) }));
    const [featured, ...rest] = articles;
    // Only the sites that actually answered.
    const sources = [...new Set(articles.map(article => article.source))];

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801]">
            <AutoRefresh minutes={30} />
            <PageWrapper>
                <PageHeader
                    title="Latest news"
                    description="Formula 1 stories from Motorsport.com, The Race and BBC Sport, newest first."
                />

                <section className="bg-[#0A0A0A] py-5 md:py-6 px-4 md:px-12">
                    <div className="container-custom">
                        {source === 'unavailable' ? (
                            <ErrorPanel title="News unavailable" message="None of the news sources could be loaded. Please try again shortly." />
                        ) : (
                            <>
                                <div className="mb-12">
                                    <FeaturedCard article={featured} />
                                </div>

                                {rest.length > 0 && (
                                    <div className="flex items-center space-x-4 mb-8">
                                        <h2 className="font-condensed text-2xl font-bold text-white">All stories</h2>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {rest.map(article => <NewsCard key={article.link} article={article} />)}
                                </div>

                                <div className="mt-12 pt-8 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 text-gray-600 text-xs uppercase tracking-widest font-condensed">
                                        <Rss size={10} />
                                        {sources.length === 1 ? 'Source' : 'Sources'}: {sources.join(', ')}
                                    </div>
                                    <div className="text-gray-600 text-xs uppercase tracking-widest font-condensed">
                                        Newest story: {featured.age}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </section>
            </PageWrapper>
        </main>
    );
}
