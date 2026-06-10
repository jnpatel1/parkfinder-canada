"use client";

import { useState } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/parks";

interface FilterPanelProps {
  active: CategoryId[];
  onToggle: (id: CategoryId) => void;
}

export default function FilterPanel({ active, onToggle }: FilterPanelProps) {
  const [open, setOpen] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 640px)").matches
  );

  return (
    <div className="pointer-events-auto">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="filter-panel"
        onClick={() => setOpen((o) => !o)}
        className="rounded-full border-2 border-forest bg-cream px-4 py-2 text-xs font-bold uppercase tracking-widest text-forest shadow-badge-sm transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-warm focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
      >
        {open ? "▾" : "▸"} Filter the wild
      </button>
      {open && (
        <fieldset
          id="filter-panel"
          className="rise mt-2 rounded-2xl border-2 border-forest bg-cream p-3 shadow-badge"
        >
          <legend className="sr-only">Show park types</legend>
          {CATEGORIES.map((cat) => {
            const checked = active.includes(cat.id);
            return (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-forest hover:bg-parchment"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(cat.id)}
                  className="h-4 w-4 accent-[#1E4A2E] focus-visible:ring-2 focus-visible:ring-amber-warm"
                />
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-full border border-forest/40"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.label}
                <span aria-hidden="true" className="ml-auto pl-2">
                  {cat.emoji}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
