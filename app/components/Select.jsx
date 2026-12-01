"use client";
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

const GAP = 4;
const MAX_HEIGHT = 320;
const EDGE = 8; // space kept between the list and the screen edge

// A themed replacement for <select>, whose open list cannot be styled.
// Focus stays on the button while the list is open (the ARIA "select-only combobox").
// The list is a popover, so no parent with hidden overflow can clip it.
export default function Select({ value, options, onChange, disabled, className = '', ...aria }) {
    const id = useId();
    const button = useRef(null);
    const list = useRef(null);
    const typed = useRef({ text: '', at: 0 });
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);

    const selected = options.findIndex(option => option.value === value);

    const show = (index = Math.max(selected, 0)) => {
        setActive(index);
        setOpen(true);
    };

    const choose = (index) => {
        setOpen(false);
        if (index !== selected) onChange(options[index].value);
    };

    // Place the list under the button, or above it when there is more room there.
    useEffect(() => {
        const popup = list.current;
        if (!open || !popup) return;

        const place = () => {
            const box = button.current.getBoundingClientRect();
            const screenWidth = document.documentElement.clientWidth;
            const below = window.innerHeight - box.bottom - GAP - EDGE;
            const above = box.top - GAP - EDGE;
            const upward = below < Math.min(popup.scrollHeight, MAX_HEIGHT) && above > below;

            popup.style.minWidth = `${box.width}px`;
            popup.style.maxWidth = `${screenWidth - EDGE * 2}px`;
            popup.style.maxHeight = `${Math.min(MAX_HEIGHT, upward ? above : below)}px`;
            popup.style.top = upward ? 'auto' : `${box.bottom + GAP}px`;
            popup.style.bottom = upward ? `${window.innerHeight - box.top + GAP}px` : 'auto';
            popup.style.left = `${Math.max(EDGE, Math.min(box.left, screenWidth - popup.offsetWidth - EDGE))}px`;
        };

        popup.showPopover();
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [open]);

    // Scroll only the list, never the page, to keep the highlighted option visible.
    useEffect(() => {
        const popup = list.current;
        const option = popup?.children[active];
        if (!open || !option) return;
        if (option.offsetTop < popup.scrollTop) popup.scrollTop = option.offsetTop;
        const overflow = option.offsetTop + option.offsetHeight - popup.clientHeight;
        if (overflow > popup.scrollTop) popup.scrollTop = overflow;
    }, [open, active]);

    // Typing jumps to the first option with a word starting that way, such as a year or a surname.
    const search = (key) => {
        const now = Date.now();
        const text = (now - typed.current.at < 700 ? typed.current.text : '') + key.toLowerCase();
        typed.current = { text, at: now };
        const matches = (test) => options.findIndex(option => test(option.label.toLowerCase()));
        let index = matches(label => label.startsWith(text));
        if (index < 0) index = matches(label => label.includes(` ${text}`));
        if (index >= 0) show(index);
    };

    const onKeyDown = (event) => {
        const { key } = event;
        const last = options.length - 1;
        const move = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: last, PageDown: active + 8, PageUp: active - 8 }[key];

        if (move !== undefined) {
            event.preventDefault();
            if (!open) show(key === 'Home' ? 0 : key === 'End' ? last : undefined);
            else setActive(Math.min(last, Math.max(0, move)));
        } else if (key === 'Enter' || (key === ' ' && Date.now() - typed.current.at >= 700)) {
            event.preventDefault();
            if (open) choose(active);
            else show();
        } else if (key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
        } else if (key === 'Tab' && open) {
            choose(active);
        } else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
            event.preventDefault();
            search(key);
        }
    };

    return (
        <>
            <button
                {...aria}
                ref={button}
                type="button"
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? `${id}-list` : undefined}
                aria-activedescendant={open ? `${id}-${active}` : undefined}
                disabled={disabled}
                onClick={() => {
                    button.current.focus(); // Safari does not focus buttons on click
                    if (open) setOpen(false);
                    else show();
                }}
                onKeyDown={onKeyDown}
                // Without this, releasing Space clicks the button and toggles the list again.
                onKeyUp={event => { if (event.key === ' ') event.preventDefault(); }}
                onBlur={() => setOpen(false)}
                className={`inline-flex items-center justify-between gap-3 min-w-0 bg-[#1A1A1A] border rounded-sm text-left text-white font-condensed font-bold uppercase tracking-wide cursor-pointer transition-colors hover:border-[#FF1801]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF1801] disabled:opacity-50 disabled:cursor-wait ${open ? 'border-[#FF1801]' : 'border-white/10'} ${className}`}
            >
                <span className="truncate">{options[selected]?.label}</span>
                <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-[#FF1801] transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <ul
                    ref={list}
                    id={`${id}-list`}
                    role="listbox"
                    aria-label={aria['aria-label']}
                    aria-labelledby={aria['aria-labelledby']}
                    popover="manual"
                    // Keep focus on the button while the list is clicked or its scrollbar dragged.
                    onMouseDown={event => event.preventDefault()}
                    className="themed-scroll fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-sm border border-white/15 border-t-2 border-t-[#FF1801] bg-[#111] p-0 py-1 shadow-2xl shadow-black/80"
                >
                    {options.map((option, index) => (
                        <li
                            key={option.value}
                            id={`${id}-${index}`}
                            role="option"
                            aria-selected={index === selected}
                            onMouseMove={() => setActive(index)}
                            onClick={() => choose(index)}
                            className={`cursor-pointer truncate border-l-2 px-3 py-2 font-condensed text-sm font-bold uppercase tracking-wider ${index === selected ? 'border-l-[#FF1801] text-white' : 'border-l-transparent text-gray-400'} ${index === active ? 'bg-[#FF1801]/20 text-white' : ''}`}
                        >
                            {option.label}
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
