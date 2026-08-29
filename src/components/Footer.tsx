import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";
import { marketLinks, token } from "@/config/token";
import { houseTotals } from "@/data/floor";
import { sol } from "@/lib/format";

/**
 * The strip along the bottom.
 *
 * The reference point most people want at a glance is the house token, so it
 * sits on the right where a price ticker would. It says plainly that the token
 * is not trading yet rather than showing a market cap of nothing.
 */
export function Footer() {
  return (
    <footer className="mt-14 border-t border-[var(--line-soft)]">
      <div className="mx-auto flex max-w-[92rem] flex-col gap-4 px-4 py-5 sm:px-6 md:flex-row md:items-center">
        <div className="flex items-center gap-3">
          <Image
            src="/images/logo-square.webp"
            alt=""
            width={26}
            height={26}
            className="rounded"
          />
          <div>
            <p className="display text-sm">
              Degen<span className="text-brass">Haus</span>
            </p>
            <p className="text-[0.6875rem] text-[var(--color-ash)]">
              {brand.motto}
            </p>
          </div>
        </div>

        <div className="tabular flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.6875rem] text-[var(--color-ash)] md:ml-6">
          <span>
            <span className="text-[var(--color-ash)]/70">Books </span>
            <span className="text-chalk">{houseTotals.books}</span>
          </span>
          <span>
            <span className="text-[var(--color-ash)]/70">Volume </span>
            <span className="text-chalk">{sol(houseTotals.volumeSol)} SOL</span>
          </span>
          <span>
            <span className="text-[var(--color-ash)]/70">Paid to managers </span>
            <span className="text-chalk">
              {sol(houseTotals.paidToManagersSol)} SOL
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[0.75rem] md:ml-auto">
          <TokenChip />
          <Link href="/docs" className="text-[var(--color-ash)] hover:text-chalk">
            Docs
          </Link>
          <a
            href={brand.links.x}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[var(--color-ash)] hover:text-chalk"
          >
            X
          </a>
          <a
            href={brand.links.streamflow}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[var(--color-ash)] hover:text-chalk"
          >
            Streamflow
          </a>
          <a
            href={brand.links.github}
            target="_blank"
            rel="noreferrer noopener"
            className="text-[var(--color-ash)] hover:text-chalk"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}

function TokenChip() {
  const inner = (
    <>
      <Image
        src="/images/tokens/degens.webp"
        alt=""
        width={16}
        height={16}
        className="rounded-full"
      />
      <span className="tabular text-brass">{token.ticker}</span>
      <span className="tabular text-[var(--color-ash)]">
        {token.live ? "market" : "not trading yet"}
      </span>
    </>
  );

  if (!token.live) {
    return (
      <span
        className="flex items-center gap-1.5"
        title="The mint is a placeholder until the token launches."
      >
        {inner}
      </span>
    );
  }

  return (
    <a
      href={marketLinks.dexscreener}
      target="_blank"
      rel="noreferrer noopener"
      className="flex items-center gap-1.5 hover:opacity-80"
    >
      {inner}
    </a>
  );
}
