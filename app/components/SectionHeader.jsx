// The title block shared by the home page sections. `children` sits on the right.
export default function SectionHeader({ id, eyebrow, title, accent, children }) {
    return (
        <div className="mb-10 flex flex-col gap-5 md:mb-12 md:flex-row md:items-end md:justify-between">
            <div>
                <p className="mb-3 font-condensed text-xs font-bold uppercase tracking-[0.35em] text-[#FF1801] md:text-sm">{eyebrow}</p>
                <h2 id={id} className="font-condensed text-4xl font-extrabold uppercase italic leading-[0.9] tracking-tighter text-white md:text-6xl">
                    {title}{' '}<br />
                    <span className="text-[#FF1801]">{accent}</span>
                </h2>
            </div>
            {children}
        </div>
    );
}
