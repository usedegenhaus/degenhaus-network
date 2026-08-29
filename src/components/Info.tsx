"use client";

import { useId, useState } from "react";

/**
 * The small question mark next to a figure.
 *
 * A number like "win rate" means whatever the house decides it means, so every
 * figure that needed a definition carries one. It opens on click as well as
 * hover, because a tooltip that only answers to a mouse answers to nobody on a
 * phone.
 */
export function Info({ children }: { children: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label="What this means"
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="grid h-3.5 w-3.5 place-items-center rounded-full border border-[var(--line)] text-[0.5rem] leading-none text-[var(--color-ash)] transition-colors hover:border-brass hover:text-brass"
      >
        i
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="panel absolute top-5 left-1/2 z-30 w-56 -translate-x-1/2 p-2.5 text-[0.6875rem] leading-relaxed text-[var(--color-ash)] shadow-xl"
        >
          {children}
        </span>
      )}
    </span>
  );
}
