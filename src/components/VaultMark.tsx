/**
 * A book's emblem.
 *
 * Drawn rather than uploaded: the floor has dozens of books and most will
 * never have a picture, so each gets a mark derived from its own id. Same id,
 * same emblem, every time — and no request per row.
 *
 * The initial does the identifying and gets the middle of the tile to itself.
 * The bars along the bottom edge vary by id too, but they are texture, not a
 * second thing to read, so they stay out of the letter's way.
 */

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h ^ (h >>> 15)) >>> 0;
}

/** Brass through to cool grey, so the floor is not one colour. */
const HUES = [38, 34, 44, 28, 16, 96, 168, 202, 262, 320];

export function VaultMark({
  id,
  name,
  size = 36,
}: {
  id: string;
  name: string;
  size?: number;
}) {
  const h = hash(id);
  const hue = HUES[h % HUES.length];
  const tilt = (h >> 4) % 4;
  const bars = [
    34 + ((h >> 6) % 46),
    52 + ((h >> 10) % 44),
    28 + ((h >> 14) % 52),
    62 + ((h >> 18) % 34),
  ];
  const initial = name.trim().charAt(0).toUpperCase() || "·";

  return (
    <span
      aria-hidden
      title={name}
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        position: "relative",
        display: "block",
        borderRadius: 6,
        overflow: "hidden",
        background: `linear-gradient(${140 + tilt * 25}deg, hsl(${hue} 40% 21%), hsl(${hue} 28% 10%))`,
        border: "1px solid rgba(239,231,218,0.09)",
      }}
    >
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          paddingBottom: size * 0.12,
          fontFamily: "var(--font-display)",
          fontSize: size * 0.46,
          fontWeight: 700,
          lineHeight: 1,
          color: `hsl(${hue} 55% 78%)`,
        }}
      >
        {initial}
      </span>

      {/* A skyline along the bottom edge: the book, in four bars. */}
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
        {bars.map((b, i) => (
          <span
            key={i}
            style={{
              flex: 1,
              height: `${b}%`,
              background: `hsl(${hue} 50% 60%)`,
              opacity: 0.42,
            }}
          />
        ))}
      </span>
    </span>
  );
}
