import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";

/**
 * The mark and the name, set the way the brand's own cover sets them:
 * the diamond in a dark tile, "Degenhaus" in white, ".fund" in green.
 *
 * Always a link home, wherever it appears.
 */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5"
      aria-label={`${brand.name} — home`}
    >
      <Image
        src="/images/logo-square.webp"
        alt=""
        width={30}
        height={30}
        className="rounded-lg"
        priority
      />
      {!compact && (
        <span className="display text-[1.0625rem] tracking-tight">
          Degenhaus<span className="text-neon">.fund</span>
        </span>
      )}
    </Link>
  );
}
