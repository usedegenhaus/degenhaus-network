/**
 * A token's mark.
 *
 * Tokens the floor has traded have one drawn for them. Anything bought by
 * pasting an address the house has never seen does not, and that is the normal
 * case rather than a failure — so the fallback is a proper tile in the token's
 * own colour with the first letters of its symbol, not a broken image.
 *
 * A plain `img` on purpose. These are 128px marks drawn at 32, so the image
 * optimiser has nothing to save and only adds a layer between the file and the
 * table. The wallet picker has always used a plain tag for the same reason.
 *
 * Loaded eagerly, also on purpose. Thirty of these sit in a scrolling panel and
 * each is a couple of kilobytes; deferring them only staggers the table in
 * front of the reader while it fills itself in.
 */
export function TokenLogo({
  symbol,
  tint,
  logo,
  name,
  size = 32,
}: {
  symbol: string;
  tint: string;
  logo: string | null;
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
    <span
      aria-hidden
      title={name ?? symbol}
      className="grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `${tint}26`,
        border: `1px solid ${tint}66`,
      }}
    >
      <span
        className="tabular font-bold"
        style={{ color: tint, fontSize: size * 0.3 }}
      >
        {symbol.slice(0, 3)}
      </span>
    </span>
  );
}
