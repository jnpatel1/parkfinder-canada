"use client";

import { useEffect, useRef, useState } from "react";

interface Suggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface SearchBarProps {
  onSelect: (lng: number, lat: number, label: string) => void;
}

export default function SearchBar({ onSelect }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const timerRef = useRef<number>();
  const abortRef = useRef<AbortController | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 3) {
      setItems([]);
      setOpen(false);
      return;
    }
    timerRef.current = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ca&limit=6&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return;
        const data: Suggestion[] = await res.json();
        setItems(data);
        setOpen(data.length > 0);
        setHighlight(-1);
      } catch {
        /* aborted or offline — keep previous suggestions */
      }
    }, 350);
    return () => window.clearTimeout(timerRef.current);
  }, [query]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, []);

  function choose(item: Suggestion) {
    setQuery(item.display_name.split(",")[0]);
    setOpen(false);
    onSelect(parseFloat(item.lon), parseFloat(item.lat), item.display_name);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      if (items.length > 0) setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => (h + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? items.length - 1 : h - 1));
    } else if (e.key === "Enter" && highlight >= 0 && items[highlight]) {
      e.preventDefault();
      choose(items[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative w-full max-w-sm">
      <label htmlFor="park-search" className="sr-only">
        Search for a park or place in Canada
      </label>
      <input
        id="park-search"
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls="park-search-listbox"
        aria-activedescendant={
          highlight >= 0 ? `park-option-${highlight}` : undefined
        }
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        placeholder="Search a park or town…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        className="w-full rounded-full border-2 border-forest bg-cream px-5 py-2.5 text-sm font-semibold text-forest shadow-badge placeholder:text-forest/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-warm focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
      />
      {open && (
        <ul
          id="park-search-listbox"
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border-2 border-forest bg-cream shadow-badge"
        >
          {items.map((item, i) => (
            <li
              key={item.place_id}
              id={`park-option-${i}`}
              role="option"
              aria-selected={i === highlight}
              onPointerDown={(e) => {
                e.preventDefault();
                choose(item);
              }}
              onPointerMove={() => setHighlight(i)}
              className={`cursor-pointer px-4 py-2.5 text-sm leading-snug ${
                i === highlight ? "bg-forest text-cream" : "text-forest"
              }`}
            >
              <span className="font-bold">
                {item.display_name.split(",")[0]}
              </span>
              <span className="block truncate text-xs opacity-70">
                {item.display_name.split(",").slice(1, 4).join(",").trim()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
