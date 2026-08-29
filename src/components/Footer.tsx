import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";
import { CopyAddress, SocialLinks } from "@/components/CopyAddress";
import { houseTotals } from "@/data/floor";
import { sol } from "@/lib/format";

/**
 * The strip along the bottom.
 *
 * The house's own numbers on the left, the token in the middle, and the ways
 * out on the right. The contract address sits where a price ticker would,
 * because it is the thing a visitor most often came to copy.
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
              Degenhaus<span className="text-neon">.fund</span>
            </p>
            <p className="text-[0.6875rem] text-[var(--color-ash)]">
              {brand.motto}
            </p>
          </div>
        </div>

        <div className="tabular flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.6875rem] text-[var(--color-ash)] md:ml-6">
          <span>
            <span className="opacity-70">Books </span>
            <span className="text-chalk">{houseTotals.books}</span>
          </span>
          <span>
            <span className="opacity-70">Volume </span>
            <span className="text-chalk">{sol(houseTotals.volumeSol)} SOL</span>
          </span>
          <span>
            <span className="opacity-70">Paid to managers </span>
            <span className="text-chalk">
              {sol(houseTotals.paidToManagersSol)} SOL
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 md:ml-auto">
          <CopyAddress />
          <Link
            href="/docs"
            className="text-[0.75rem] text-[var(--color-ash)] transition-colors hover:text-chalk"
          >
            Docs
          </Link>
          <span
            aria-hidden
            className="hidden h-5 w-px bg-[var(--line-soft)] sm:block"
          />
          <span className="flex items-center">
            <SocialLinks />
          </span>
        </div>
      </div>
    </footer>
  );
}
