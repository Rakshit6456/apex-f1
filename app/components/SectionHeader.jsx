// The title row shared by the home page sections. `children` sits on the right.
export default function SectionHeader({ id, title, children }) {
    return (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <h2 id={id} className="font-condensed text-3xl font-bold leading-none text-white md:text-4xl">{title}</h2>
            {children}
        </div>
    );
}
