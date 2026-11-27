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

    return (
        <main className="bg-[#0A0A0A] min-h-screen text-white font-sans selection:bg-[#FF1801]">
            <AutoRefresh minutes={30} />
            <PageWrapper>
                <PageHeader
                    title="Latest"
                    subtitle="News"
                    eyebrow="F1 Paddock Coverage"
                    watermark="NEWS"
                    description="Breaking stories, race reports, and insights from the Formula 1 paddock — refreshed every 30 minutes."
                />

                <section className="bg-[#0A0A0A] py-12 md:py-20 px-4 md:px-12">
                    <div className="container-custom">
                        {source === 'unavailable' ? (
                            <ErrorPanel title="News unavailable" message="The BBC Sport feed could not be loaded. Please try again shortly." />
                        ) : (
                            <>
                                <div className="mb-12">
                                    <FeaturedCard article={featured} />
                                </div>

                                {rest.length > 0 && (
                                    <div className="flex items-center space-x-4 mb-8">
                                        <div className="w-8 md:w-12 h-[1px] bg-[#FF1801]" />
                                        <span className="text-[#FF1801] uppercase tracking-[0.3em] text-[10px] md:text-xs font-bold font-condensed flex items-center gap-2">
                                            <Rss size={10} />
                                            All Stories
                                        </span>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {rest.map(article => <NewsCard key={article.link} article={article} />)}
                                </div>

                                <div className="mt-12 pt-8 border-t border-white/5 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 text-gray-600 text-[10px] uppercase tracking-widest font-condensed">
                                        <Rss size={10} />
                                        Source: BBC Sport F1
                                    </div>
                                    <div className="text-gray-600 text-[10px] uppercase tracking-widest font-condensed">
                                        Updated every 30 min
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
