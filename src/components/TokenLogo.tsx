import { Mark } from "@/components/Mark";

/**
 * A token's mark.
 *
 * The token's own logo, as the chain names it — read from its metadata account
 * at sync time, converted to webp and served from here rather than hotlinked,
 * so a slow gateway cannot leave a table full of holes.
 *
 * When a token has no image the house does not invent one. It falls back to the
 * same lettered tile a book wears, which is the honest answer: this token has
 * no picture, here is its initial. That is the normal case for anything bought
 * by pasting a fresh address, not a failure.
 *
 * A plain `img`. These are 128px marks drawn at 32, so the image optimiser has
 * nothing to save and only adds a layer between the file and the table. Loaded
 * eagerly because thirty of them sit in a scrolling panel, and deferring only
 * staggers the table while it fills itself in.
 */
export function TokenLogo({
  symbol,
  tint,
  logo,
  name,
  size = 32,
}: {
  symbol: string;
  tint?: string;
  logo?: string | null;
  name?: string;
  size?: number;
}) {
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo}
        alt=""
        width={size}
        height={size}
        title={name ?? symbol}
        loading="eager"
        decoding="async"
        className="shrink-0 rounded-full"
        style={{ width: size, height: size, display: "block" }}
      />
    );
  }

  return (
    <Mark label={name ?? symbol} seed={symbol} tint={tint} size={size} />
  );
}
