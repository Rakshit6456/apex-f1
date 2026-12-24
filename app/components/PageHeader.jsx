// A short title bar for the inner pages, so their content is visible without scrolling.
export default function PageHeader({ title, description, children }) {
    return (
        <header className="border-b border-white/5 bg-[#0A0A0A] px-6 pb-5 pt-24 md:px-12 md:pb-6 md:pt-28">
            <div className="container-custom flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
                <div>
                    <h1 className="font-condensed text-4xl font-bold leading-none text-white md:text-5xl">{title}</h1>
                    {description && (
                        <p className="mt-3 hidden max-w-2xl text-base text-gray-400 sm:block">{description}</p>
                    )}
                </div>

                {/* Stats, selectors and so on */}
                {children && (
                    <div className="flex flex-wrap items-end gap-6 md:shrink-0 md:gap-10">{children}</div>
                )}
            </div>
        </header>
    );
}
