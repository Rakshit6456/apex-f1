export default function TyreBadge({ tyre }) {
    return (
        <span
            title={tyre.name}
            aria-label={`${tyre.name} tyre`}
            role="img"
            className="inline-flex items-center justify-center w-5 h-5 shrink-0 rounded-full text-xs font-black"
            style={{ background: tyre.color, color: tyre.ink }}
        >
            {tyre.letter}
        </span>
    );
}
