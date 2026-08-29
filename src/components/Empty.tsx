import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Nothing here yet.
 *
 * An empty panel is an invitation, so each one says what is missing and offers
 * the one action that would fill it — never a shrug.
 */
export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="plate plate-cold" aria-hidden>
        —
      </span>
      <p className="mt-1 text-sm text-chalk">{title}</p>
      {children && (
        <p className="max-w-sm text-[0.75rem] leading-relaxed text-[var(--color-ash)]">
          {children}
        </p>
      )}
      {action && (
        <Link href={action.href} className="btn btn-sm mt-2">
          {action.label}
        </Link>
      )}
    </div>
  );
}
