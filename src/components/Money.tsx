import { SOL_USD } from "@/data/floor";
import { money, sol as formatSol, solSigned } from "@/lib/format";

/**
 * SOL with its dollar value underneath.
 *
 * The floor trades in SOL, so SOL is the figure; the dollar line is there for
 * people who think in dollars and is deliberately smaller.
 */
export function Sol({
  amount,
  signed = false,
  usd = true,
  className = "",
}: {
  amount: number;
  signed?: boolean;
  usd?: boolean;
  className?: string;
}) {
  const tone = signed ? (amount > 0 ? "up" : amount < 0 ? "down" : "flat") : "";
  return (
    <span className={`tabular ${tone} ${className}`}>
      {signed ? solSigned(amount) : formatSol(amount)}
      <span className="ml-1 text-[0.75em] opacity-60">SOL</span>
      {usd && (
        <span className="ml-1.5 text-[0.75em] text-[var(--color-ash)]">
          {money(amount * SOL_USD)}
        </span>
      )}
    </span>
  );
}
