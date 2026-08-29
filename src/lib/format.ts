/**
 * How numbers are written on the floor.
 *
 * Every figure passes through here so the same amount never appears two ways
 * on one screen. All formatters are locale-fixed to en-US: a server rendering
 * in one locale and a browser hydrating in another is a mismatch, not a
 * feature.
 */

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const plain = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** USD, compact past four figures: $54, $2.2K, $51.5K. */
export function money(value: number): string {
  const abs = Math.abs(value);
  if (abs < 0.005) return "$0";
  const sign = value < 0 ? "-" : "";
  if (abs < 1000) {
    return `${sign}$${abs < 10 ? abs.toFixed(2) : Math.round(abs)}`;
  }
  return `${sign}$${compact.format(abs)}`;
}

/** USD with a leading sign, for anything that can go either way. */
export function moneySigned(value: number): string {
  if (Math.abs(value) < 0.005) return "$0";
  return value > 0 ? `+${money(value)}` : money(value);
}

/** SOL amounts: enough decimals to be honest, not enough to be noise. */
export function sol(value: number): string {
  const abs = Math.abs(value);
  if (abs === 0) return "0";
  if (abs < 0.001) return value.toFixed(5);
  if (abs < 1) return value.toFixed(3);
  if (abs < 1000) return value.toFixed(2);
  return compact.format(value);
}

export function solSigned(value: number): string {
  if (value === 0) return "0";
  return value > 0 ? `+${sol(value)}` : `-${sol(Math.abs(value))}`;
}

/** A ratio as a percentage: 0.226 becomes "23%". */
export function percent(ratio: number, places = 0): string {
  return `${(ratio * 100).toFixed(places)}%`;
}

/** An already-percentage value, signed: 6.4 becomes "+6.4%". */
export function percentSigned(value: number, places = 1): string {
  if (Math.abs(value) < 0.05) return "0%";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(places)}%`;
}

/** Market caps and other big round numbers. */
export function count(value: number): string {
  return Math.abs(value) < 1000 ? plain.format(value) : compact.format(value);
}

/** House points, always signed, because a book can be under water. */
export function points(value: number): string {
  if (value === 0) return "0";
  return value > 0 ? `+${plain.format(value)}` : plain.format(value);
}

/** Hold time as the floor says it out loud: "1d 12h", "6h", "40m". */
export function duration(hours: number): string {
  if (hours <= 0) return "—";
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = Math.floor(hours / 24);
  const rest = Math.round(hours - days * 24);
  return rest ? `${days}d ${rest}h` : `${days}d`;
}

/** How long ago, in the coarsest unit that is still true. */
export function since(timestamp: number, now: number): string {
  const days = Math.max(0, Math.floor((now - timestamp) / 86_400_000));
  if (days === 0) return "today";
  if (days === 1) return "1 day";
  if (days < 60) return `${days} days`;
  return `${Math.floor(days / 30)} months`;
}

/**
 * A shortened address, for chips and table cells.
 *
 * Never used for a token mint — those are always printed whole so they can be
 * read and copied without a gap in the middle.
 */
export function shortAddress(address: string, head = 4, tail = 4): string {
  if (address.length <= head + tail + 1) return address;
  return `${address.slice(0, head)}…${address.slice(-tail)}`;
}
