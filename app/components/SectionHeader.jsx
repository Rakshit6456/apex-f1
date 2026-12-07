// The title block shared by the home page sections. `children` sits on the right.
// `compact` keeps the title on one line, for sections that have to fit on one screen.
export default function SectionHeader({ id, eyebrow, title, accent, compact = false, children }) {
    return (
        <div className={`flex md:flex-row md:items-end md:justify-between ${compact ? 'mb-4 flex-row items-end justify-between gap-3' : 'mb-10 flex-col gap-5 md:mb-12'}`}>
            <div>
                <p className="mb-3 font-condensed text-xs font-bold uppercase tracking-[0.35em] text-[#FF1801] md:text-sm">{eyebrow}</p>
                <h2 id={id} className={`font-condensed font-extrabold uppercase italic leading-[0.9] tracking-tighter text-white ${compact ? 'text-3xl md:text-5xl' : 'text-4xl md:text-6xl'}`}>
                    {title}{' '}{!compact && <br />}
                    <span className="text-[#FF1801]">{accent}</span>
                </h2>
            </div>
            {children}
        </div>
    );
}
