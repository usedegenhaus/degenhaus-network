import Link from "next/link";
import { Plate } from "@/components/Plate";
import { VaultMark } from "@/components/VaultMark";
import type { Book } from "@/data/floor";
import { percent, percentSigned, points, shortAddress, sol } from "@/lib/format";

const FOCUS_LABEL: Record<string, string> = {
  memes: "Memes",
  utilities: "Utilities",
  everything: "Everything",
};

/**
 * One book, as a row.
 *
 * The same row serves the narrow floor panel on the home page and the wide
 * list on the explore page, and `wide` is what decides which columns exist —
 * not a viewport breakpoint. The home panel is a third of the screen while the
 * viewport is still wide, so asking `sm:` would put eight columns into 390px
 * and crush the name out of existence. Breakpoints only refine the wide
 * variant, where the row really does have the page to itself.
 */
export function BookRow({ book, wide = false }: { book: Book; wide?: boolean }) {
  const { vault } = book;
  const owner = book.manager
    ? `@${book.manager.handle}`
    : shortAddress(book.ownerWallet);

  return (
    <Link
      href={`/vault/${vault.id}`}
      className="row flex items-center gap-3 px-3 py-2.5"
    >
      <Plate seat={book.seat} />
      <VaultMark id={vault.id} name={vault.name} size={wide ? 36 : 30} />

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[0.8125rem] font-medium text-chalk">
            {vault.name}
          </span>
          {vault.verified && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-brass"
              title="The house has checked who runs this book"
              aria-label="Checked by the house"
            />
          )}
        </span>
        <span className="tabular flex items-center gap-1.5 truncate text-[0.6875rem] text-[var(--color-ash)]">
          <span className="truncate">{owner}</span>
          <span className="opacity-50">·</span>
          <span className="shrink-0">{vault.profitFee}% fee</span>
          {!wide && (
            <>
              <span className="opacity-50">·</span>
              <span className="shrink-0">
                {book.tradeCount ? `${percent(book.winRate)} won` : "no trades"}
              </span>
            </>
          )}
        </span>
      </span>

      {wide && (
        <>
          <Column value={FOCUS_LABEL[vault.focus]} label="lane" className="hidden w-24 sm:block" />
          <Column
            value={book.tradeCount || "—"}
            label="closed"
            className="hidden w-20 sm:block"
          />
          <Column
            value={book.tradeCount ? percent(book.winRate) : "—"}
            label="won"
            className="hidden w-20 md:block"
            tone={book.winRate >= 0.5 && book.tradeCount ? "up" : "plain"}
          />
          <Column
            value={vault.volumeSol ? sol(vault.volumeSol) : "—"}
            label="SOL traded"
            className="hidden w-24 lg:block"
          />
          <Column
            value={vault.earningsSol ? sol(vault.earningsSol) : "—"}
            label="SOL in fees"
            className="hidden w-24 lg:block"
          />
        </>
      )}

      <span className="w-[4.5rem] shrink-0 text-right">
        <span
          className={`tabular block text-[0.8125rem] ${
            vault.points > 0 ? "up" : vault.points < 0 ? "down" : "flat"
          }`}
        >
          {points(vault.points)}
        </span>
        <span
          className={`tabular block text-[0.625rem] ${
            vault.dayChangePct > 0
              ? "up"
              : vault.dayChangePct < 0
                ? "down"
                : "flat"
          }`}
        >
          {vault.dayChangePct ? percentSigned(vault.dayChangePct) : "—"}
        </span>
      </span>
    </Link>
  );
}

function Column({
  value,
  label,
  className,
  tone = "plain",
}: {
  value: React.ReactNode;
  label: string;
  className: string;
  tone?: "plain" | "up";
}) {
  return (
    <span className={`tabular shrink-0 text-right text-[0.6875rem] ${className}`}>
      <span className={`block ${tone === "up" ? "up" : "text-chalk"}`}>
        {value}
      </span>
      <span className="block text-[var(--color-ash)]">{label}</span>
    </span>
  );
}
