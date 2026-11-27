// A short title bar for the inner pages, so their content is visible without scrolling.
export default function PageHeader({
    title,
    subtitle,
    eyebrow,
    description,
    watermark,
    children,
    className = ""
}) {
    return (
        <header className={`pt-24 md:pt-28 pb-5 md:pb-6 px-6 md:px-12 relative overflow-hidden bg-[#0A0A0A] border-b border-white/5 ${className}`}>
            {/* Background Watermark */}
            {watermark && (
                <div aria-hidden="true" className="absolute right-0 md:right-1/4 top-1/2 -translate-y-1/3 text-8xl md:text-[10rem] leading-none font-black text-white/[0.03] font-condensed pointer-events-none select-none italic z-0">
                    {watermark}
                </div>
            )}

            <div className="container-custom relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-10">
                <div>
                    {/* Eyebrow Label */}
                    {eyebrow && (
                        <div className="flex items-center space-x-3 mb-2">
                            <div className="w-8 h-[1px] bg-[#FF1801]"></div>
                            <span className="text-[#FF1801] uppercase tracking-[0.2em] md:tracking-[0.3em] text-[10px] md:text-xs font-bold font-condensed">
                                {eyebrow}
                            </span>
                        </div>
                    )}

                    {/* Main Title */}
                    <h1 className="text-4xl md:text-5xl font-black text-white leading-none uppercase italic font-condensed">
                        {title}
                        {subtitle && <span className="text-[#FF1801]"> {subtitle}</span>}
                    </h1>

                    {/* Description Text */}
                    {description && (
                        <p className="hidden sm:block text-gray-400 text-sm max-w-2xl font-light mt-2 italic">
                            {description}
                        </p>
                    )}
                </div>

                {/* Extra Content (Stats, Selectors, etc.) */}
                {children && (
                    <div className="flex flex-wrap items-end gap-6 md:gap-10 md:shrink-0">
                        {children}
                    </div>
                )}
            </div>
        </header>
    );
}
