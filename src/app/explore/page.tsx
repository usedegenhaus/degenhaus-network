"use client";

/**
 * The full floor.
 *
 * The home panel is a preview; this is the list you actually browse. Same
 * rows, more columns, and paged rather than scrolled — a floor of sixty books
 * is a thing you read a page at a time, not a thing you flick past.
 */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BookRow } from "@/components/BookRow";
import { Empty } from "@/components/Empty";
import { selectBooks, type Focus, type Sort } from "@/data/floor";

const PER_PAGE = 12;

const FOCUS_TABS: { id: Focus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "memes", label: "Memes" },
  { id: "utilities", label: "Utilities" },
  { id: "everything", label: "Everything" },
];

export default function ExplorePage() {
  const [focus, setFocus] = useState<Focus | "all">("all");
  const [sort, setSort] = useState<Sort>("seat");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const rows = useMemo(
    () => selectBooks({ focus, query, sort }),
    [focus, query, sort],
  );

  // Filtering to four results while sitting on page five shows an empty list
  // that looks like a bug. Any change to the filters starts again at page one.
  useEffect(() => setPage(1), [focus, sort, query]);

  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const current = Math.min(page, pages);
  const slice = rows.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <div className="mx-auto max-w-[76rem] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">The floor</p>
          <h1 className="display mt-1 text-3xl">Every book in the house</h1>
          <p className="mt-2 max-w-prose text-[var(--color-ash)]">
            Seats are ranked by house points, which come from what a book has
            actually returned — not by how much money it holds. A book with no
            closed trades has no seat worth reading.
          </p>
        </div>
        <Link href="/trader" className="btn btn-brass">
          Run your own book →
        </Link>
      </div>

      <section className="panel settle">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--line-soft)] px-3 py-3">
          <input
            className="field max-w-xs flex-1"
            placeholder="Find a book or a manager"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find a book or a manager"
          />
          <div className="seg">
            {FOCUS_TABS.map((t) => (
              <button
                key={t.id}
                aria-pressed={focus === t.id}
                onClick={() => setFocus(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="seg ml-auto">
            <button aria-pressed={sort === "seat"} onClick={() => setSort("seat")}>
              Seat
            </button>
            <button
              aria-pressed={sort === "newest"}
              onClick={() => setSort("newest")}
            >
              Newest
            </button>
          </div>
        </div>

        <div>
          {slice.length === 0 ? (
            <Empty title="No book matches that.">
              Try a shorter search, or set the focus back to All.
            </Empty>
          ) : (
            slice.map((b) => <BookRow key={b.vault.id} book={b} wide />)
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-3 py-2.5">
          <button
            className="btn btn-sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={current <= 1}
          >
            ← Back
          </button>
          <p className="tabular text-[0.6875rem] text-[var(--color-ash)]">
            Page {current} of {pages} · {rows.length} books
          </p>
          <button
            className="btn btn-sm"
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
            disabled={current >= pages}
          >
            Next →
          </button>
        </div>
      </section>
    </div>
  );
}
