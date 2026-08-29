import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";

/** The mark and the name. Always a link home, wherever it appears. */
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
        className="rounded-md"
        priority
      />
      {!compact && (
        <span className="display text-[1.0625rem] tracking-tight">
          Degen<span className="text-brass">Haus</span>
        </span>
      )}
    </Link>
  );
}
