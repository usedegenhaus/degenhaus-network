/**
 * The house mark.
 *
 * One drawn tile, used for both books and tokens, so a dense table reads as one
 * surface instead of two. Nothing here is fetched: the floor has dozens of
 * books and hundreds of traded tokens, most of which will never have a picture,
 * and a drawn mark is the same every time without a request per row.
 *
 * An earlier version gave tokens full-colour character avatars. They were
 * livelier in isolation and wrong in place — beside a column of figures they
 * shouted, and the eye went to a cartoon instead of the number it came to read.
 * A data table wants its marks quiet.
 *
 * The one distinction kept is meaningful rather than decorative: books carry a
 * small skyline along the bottom edge because a book has a record over time.
 * A token row does not, so it gets the ground and the letter alone.
 */

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h ^ (h >>> 15)) >>> 0;
}

/** Spread around the wheel, so a column of marks is not one colour. */
const HUES = [38, 34, 44, 28, 16, 96, 168, 202, 262, 320];

export function Mark({
  label,
  seed,
  tint,
  bars = false,
  size = 32,
}: {
  /** The thing being marked. Its first letter is the mark. */
  label: string;
  /** What the colour is derived from, when no tint is given. */
  seed: string;
  /** An explicit colour, for anything that already has one of its own. */
  tint?: string;
  /** Draw the skyline. Books have a record; tokens in a row do not. */
  bars?: boolean;
  size?: number;
}) {
  const h = hash(seed);
  const hue = HUES[h % HUES.length];
  const tilt = (h >> 4) % 4;
  const initial = label.trim().charAt(0).toUpperCase() || "·";

  // A supplied tint is used as-is for the letter and mixed down for the
  // ground; a derived one comes from the hue wheel. Either way the ground
  // stays dark enough that the figures beside it keep the eye.
  const ink = tint ?? `hsl(${hue} 55% 78%)`;
  const from = tint ? `${tint}2e` : `hsl(${hue} 40% 21%)`;
  const to = tint ? `${tint}12` : `hsl(${hue} 28% 10%)`;

  return (
    <span
      aria-hidden
      title={label}
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        position: "relative",
        display: "block",
        borderRadius: size * 0.19,
        overflow: "hidden",
        background: `linear-gradient(${140 + tilt * 25}deg, ${from}, ${to})`,
        border: "1px solid rgba(237,237,239,0.09)",
      }}
    >
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          paddingBottom: bars ? size * 0.12 : 0,
          fontFamily: "var(--font-display)",
          fontSize: size * (bars ? 0.46 : 0.44),
          fontWeight: 700,
          lineHeight: 1,
          color: ink,
        }}
      >
        {initial}
      </span>

      {bars && <Skyline seed={h} tint={ink} size={size} />}
    </span>
  );
}

function Skyline({
  seed,
  tint,
  size,
}: {
  seed: number;
  tint: string;
  size: number;
}) {
  const heights = [
    34 + ((seed >> 6) % 46),
    52 + ((seed >> 10) % 44),
    28 + ((seed >> 14) % 52),
    62 + ((seed >> 18) % 34),
  ];
  return (
    <span
      style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        left: 0,
        height: size * 0.2,
        display: "flex",
        alignItems: "flex-end",
        gap: 1,
        padding: "0 2px",
      }}
    >
      {heights.map((h, i) => (
        <span
          key={i}
          style={{
            flex: 1,
            height: `${h}%`,
            background: tint,
            opacity: 0.42,
          }}
        />
      ))}
    </span>
  );
}
