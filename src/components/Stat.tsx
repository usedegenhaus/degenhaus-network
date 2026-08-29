import type { ReactNode } from "react";
import { Info } from "@/components/Info";

/**
 * A labelled figure.
 *
 * The label is small and quiet, the figure is large and monospaced. Anything
 * whose definition is the house's own choice carries a note explaining it.
 */
export function Stat({
  label,
  value,
  note,
  sub,
  tone = "plain",
}: {
  label: string;
  value: ReactNode;
  /** Definition, when the figure needs one. */
  note?: string;
  sub?: ReactNode;
  tone?: "plain" | "up" | "down";
}) {
  return (
    <div className="panel-flat p-3">
      <p className="eyebrow flex items-center gap-1.5">
        {label}
        {note && <Info>{note}</Info>}
      </p>
      <p
        className={`tabular mt-1.5 text-lg ${
          tone === "up" ? "up" : tone === "down" ? "down" : "text-chalk"
        }`}
      >
        {value}
      </p>
      {sub && (
        <p className="tabular mt-0.5 text-[0.6875rem] text-[var(--color-ash)]">
          {sub}
        </p>
      )}
    </div>
  );
}
