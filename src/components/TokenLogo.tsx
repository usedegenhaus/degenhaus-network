import { Mark } from "@/components/Mark";

/**
 * A token's mark.
 *
 * The same tile a book wears, minus the skyline: a token in a trade row has no
 * record of its own to show. Colour comes from the token's own tint where the
 * floor knows it, and from the symbol otherwise — so a pasted address the house
 * has never seen still gets a stable mark rather than a blank.
 */
export function TokenLogo({
  symbol,
  tint,
  name,
  size = 32,
}: {
  symbol: string;
  tint?: string;
  name?: string;
  size?: number;
}) {
  return (
    <Mark
      label={name ?? symbol}
      seed={symbol}
      tint={tint}
      size={size}
    />
  );
}
