/**
 * The floor, as shipped.
 *
 * Every book, manager and trade below is written into the repository rather
 * than fetched: the house has no database yet, and a fixed floor renders the
 * same on every machine and every deploy. Figures are illustrative — they are
 * here so the interface can be read and judged, not so anyone can be told what
 * a stranger earned last Tuesday.
 *
 * Swap this file for a real feed and nothing above it has to change: the rest
 * of the app only ever reads the shapes in ./types.
 */

import { CHAIN_TOKENS } from "./tokens.generated";
import type { Investor, Manager, Position, Vault } from "./types";

/** What SOL is worth in the seed, so USD figures stay internally consistent. */
export const SOL_USD = 104;

/* ------------------------------------------------------------------ *
 * Deterministic filler
 *
 * Addresses and the long tail of empty books are derived from a fixed
 * seed, so the floor is identical on every render without hand-typing
 * sixty base58 strings.
 * ------------------------------------------------------------------ */

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** Small, fast, fully deterministic — same seed, same stream, forever. */
function rng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A base58 string the same shape as a Solana address. */
function address(seed: string, length = 44): string {
  const next = rng(`address:${seed}`);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += BASE58[Math.floor(next() * BASE58.length)];
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Managers
 * ------------------------------------------------------------------ */

const MANAGER_SEED: [id: string, handle: string, verified: boolean][] = [
  ["nachtschicht", "nachtschicht", true],
  ["kettleman", "kettleman", true],
  ["owlhours", "owl_hours", true],
  ["hausmeister", "hausmeister", true],
  ["saltmine", "saltmine", false],
  ["thirdbell", "third_bell", true],
  ["quietmoney", "quietmoney", false],
  ["kellerkind", "kellerkind", true],
  ["brasssection", "brass_section", false],
  ["ferris", "ferris_runs_it", false],
  ["lowfloat", "lowfloatclub", true],
  ["marzipan", "marzipan", false],
  ["ninelives", "ninelives", false],
  ["coldtable", "coldtable", false],
  ["longweekend", "longweekend", false],
  ["dachboden", "dachboden", false],
  ["tabularasa", "tabula_rasa", false],
  ["feral", "feralcapital", false],
  ["plinth", "plinth", false],
  ["gutterball", "gutterball", false],
  ["bleedslower", "bleedslower", false],
  ["anvil", "anvil", false],
];

export const managers: Manager[] = MANAGER_SEED.map(
  ([id, handle, verified]) => ({
    id,
    handle,
    wallet: address(`manager:${id}`),
    verified,
  }),
);

const managerById = new Map(managers.map((m) => [m.id, m]));

export function manager(id: string): Manager {
  const found = managerById.get(id);
  if (!found) throw new Error(`No manager seeded under "${id}".`);
  return found;
}

/* ------------------------------------------------------------------ *
 * Tokens the floor has traded
 *
 * Real Solana mints. Name, symbol, logo and market cap are resolved from
 * each token's own metadata account by scripts/sync-tokens.mjs — nothing
 * about a token is described here, because the chain already describes it.
 * ------------------------------------------------------------------ */

const TOKENS = CHAIN_TOKENS;

/**
 * A colour for a token, derived from its mint.
 *
 * Only used behind the letter when an image is missing. Real tokens carry no
 * colour on chain, and picking one by hand for twenty of them would be twenty
 * more opinions nobody asked for.
 */
function tintFor(mint: string): string {
  const hues = [38, 34, 44, 28, 16, 96, 168, 202, 262, 320];
  const next = rng(`tint:${mint}`);
  const hue = hues[Math.floor(next() * hues.length)];
  return `hsl(${hue} 55% 62%)`;
}

let positionCounter = 0;

/**
 * One traded position.
 *
 * `exit` is the SOL the position returned; leave it out and the position is
 * still open, which is what the open-trades tables read.
 *
 * `entryMc` and `markMc` are given as a shape rather than as figures: what
 * matters in the seed is the ratio between them, since that is what the trade's
 * return story rests on. They are then anchored so the exit sits at the token's
 * real market cap. Without that anchoring a BONK trade would show an entry cap
 * of forty thousand dollars — a number invented for a token that does not
 * exist, printed beside a token that does.
 */
function position(input: {
  token: number;
  cost: number;
  exit?: number;
  held: number;
  entryMc: number;
  markMc: number;
}): Position {
  const token = TOKENS[input.token % TOKENS.length];
  positionCounter += 1;
  const id = `p${positionCounter.toString().padStart(3, "0")}`;

  const shape = input.markMc > 0 ? input.entryMc / input.markMc : 1;
  const markMc = token.marketCapUsd || input.markMc;

  return {
    id,
    token: token.name,
    symbol: token.symbol,
    mint: token.mint,
    tint: tintFor(token.mint),
    logo: token.logo,
    costSol: input.cost,
    exitSol: input.exit ?? 0,
    heldHours: input.held,
    entryMc: Math.round(markMc * shape),
    markMc: Math.round(markMc),
    open: input.exit === undefined,
  };
}

/* ------------------------------------------------------------------ *
 * Books with a history
 * ------------------------------------------------------------------ */

function backers(vaultId: string, count: number, total: number): Investor[] {
  if (count === 0) return [];
  const next = rng(`backers:${vaultId}`);
  const weights = Array.from({ length: count }, () => 0.3 + next());
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w, i) => ({
    wallet: address(`backer:${vaultId}:${i}`),
    stakeSol: round(((w / sum) * total) / 1, 3),
    pnlSol: round((next() - 0.42) * total * 0.22, 3),
  }));
}

function round(value: number, places: number): number {
  const f = 10 ** places;
  return Math.round(value * f) / f;
}

interface Seed {
  id: string;
  name: string;
  managerId: string;
  focus: Vault["focus"];
  profitFee: number;
  verified: boolean;
  freeSol: number;
  depositedSol: number;
  earningsSol: number;
  volumeSol: number;
  points: number;
  dayChangePct: number;
  /** Days ago the book opened. */
  age: number;
  backerCount: number;
  positions: Position[];
}

const SEEDS: Seed[] = [
  {
    id: "nachtschicht",
    name: "Nachtschicht",
    managerId: "nachtschicht",
    focus: "memes",
    profitFee: 22,
    verified: true,
    freeSol: 41.82,
    depositedSol: 214.5,
    earningsSol: 18.44,
    volumeSol: 4960,
    points: 2418,
    dayChangePct: 6.4,
    age: 118,
    backerCount: 34,
    positions: [
      position({ token: 0, cost: 8.4, exit: 31.7, held: 19, entryMc: 41_000, markMc: 168_000 }),
      position({ token: 6, cost: 6.1, exit: 14.9, held: 7, entryMc: 88_000, markMc: 219_000 }),
      position({ token: 3, cost: 12, exit: 21.4, held: 52, entryMc: 210_000, markMc: 383_000 }),
      position({ token: 10, cost: 9.2, exit: 4.1, held: 3, entryMc: 640_000, markMc: 284_000 }),
      position({ token: 18, cost: 5.5, exit: 8.8, held: 26, entryMc: 96_000, markMc: 155_000 }),
      position({ token: 12, cost: 7.3, exit: 2.6, held: 11, entryMc: 1_240_000, markMc: 441_000 }),
      position({ token: 1, cost: 14.6, exit: 26.2, held: 40, entryMc: 74_000, markMc: 133_000 }),
      position({ token: 9, cost: 4.8, held: 6, entryMc: 118_000, markMc: 246_000 }),
      position({ token: 15, cost: 6.4, held: 21, entryMc: 305_000, markMc: 271_000 }),
    ],
  },
  {
    id: "ironkettle",
    name: "Iron Kettle",
    managerId: "kettleman",
    focus: "everything",
    profitFee: 20,
    verified: true,
    freeSol: 27.05,
    depositedSol: 168.2,
    earningsSol: 11.9,
    volumeSol: 2870,
    points: 1642,
    dayChangePct: -2.1,
    age: 96,
    backerCount: 21,
    positions: [
      position({ token: 5, cost: 11.4, exit: 27.8, held: 33, entryMc: 62_000, markMc: 151_000 }),
      position({ token: 13, cost: 8.9, exit: 12.1, held: 14, entryMc: 180_000, markMc: 244_000 }),
      position({ token: 20, cost: 6.7, exit: 3.2, held: 9, entryMc: 420_000, markMc: 201_000 }),
      position({ token: 2, cost: 10.1, exit: 18.6, held: 61, entryMc: 137_000, markMc: 252_000 }),
      position({ token: 17, cost: 5.2, exit: 5.4, held: 18, entryMc: 88_000, markMc: 91_000 }),
      position({ token: 8, cost: 9.6, held: 4, entryMc: 205_000, markMc: 318_000 }),
    ],
  },
  {
    id: "owlhours",
    name: "Owl Hours",
    managerId: "owlhours",
    focus: "memes",
    profitFee: 25,
    verified: true,
    freeSol: 9.31,
    depositedSol: 92.4,
    earningsSol: 14.2,
    volumeSol: 2140,
    points: 1387,
    dayChangePct: 18.9,
    age: 74,
    backerCount: 16,
    positions: [
      position({ token: 11, cost: 4.2, exit: 22.6, held: 12, entryMc: 29_000, markMc: 178_000 }),
      position({ token: 4, cost: 7.8, exit: 15.3, held: 30, entryMc: 71_000, markMc: 141_000 }),
      position({ token: 19, cost: 3.9, exit: 1.4, held: 5, entryMc: 512_000, markMc: 188_000 }),
      position({ token: 14, cost: 6.3, exit: 9.9, held: 47, entryMc: 104_000, markMc: 167_000 }),
      position({ token: 7, cost: 5.1, held: 2, entryMc: 66_000, markMc: 121_000 }),
    ],
  },
  {
    id: "hausmeister",
    name: "Hausmeister",
    managerId: "hausmeister",
    focus: "utilities",
    profitFee: 15,
    verified: true,
    freeSol: 33.6,
    depositedSol: 141.0,
    earningsSol: 6.8,
    volumeSol: 1620,
    points: 968,
    dayChangePct: 3.2,
    age: 132,
    backerCount: 12,
    positions: [
      position({ token: 16, cost: 12.5, exit: 19.8, held: 88, entryMc: 340_000, markMc: 542_000 }),
      position({ token: 21, cost: 8.1, exit: 10.4, held: 64, entryMc: 122_000, markMc: 157_000 }),
      position({ token: 12, cost: 7.4, exit: 6.1, held: 41, entryMc: 288_000, markMc: 237_000 }),
      position({ token: 3, cost: 9.0, held: 15, entryMc: 196_000, markMc: 208_000 }),
    ],
  },
  {
    id: "saltmine",
    name: "Salt Mine",
    managerId: "saltmine",
    focus: "memes",
    profitFee: 25,
    verified: false,
    freeSol: 4.18,
    depositedSol: 63.7,
    earningsSol: 3.1,
    volumeSol: 1180,
    points: 614,
    dayChangePct: -11.4,
    age: 58,
    backerCount: 9,
    positions: [
      position({ token: 9, cost: 6.2, exit: 14.1, held: 23, entryMc: 55_000, markMc: 126_000 }),
      position({ token: 1, cost: 5.8, exit: 2.0, held: 6, entryMc: 390_000, markMc: 134_000 }),
      position({ token: 15, cost: 4.4, exit: 7.2, held: 35, entryMc: 81_000, markMc: 132_000 }),
      position({ token: 0, cost: 3.6, held: 9, entryMc: 148_000, markMc: 112_000 }),
    ],
  },
  {
    id: "thirdbell",
    name: "Third Bell",
    managerId: "thirdbell",
    focus: "everything",
    profitFee: 18,
    verified: true,
    freeSol: 16.44,
    depositedSol: 77.9,
    earningsSol: 4.6,
    volumeSol: 940,
    points: 502,
    dayChangePct: 1.1,
    age: 45,
    backerCount: 11,
    positions: [
      position({ token: 2, cost: 7.1, exit: 12.8, held: 27, entryMc: 93_000, markMc: 168_000 }),
      position({ token: 10, cost: 5.5, exit: 4.9, held: 13, entryMc: 214_000, markMc: 191_000 }),
      position({ token: 6, cost: 6.8, held: 31, entryMc: 130_000, markMc: 174_000 }),
    ],
  },
  {
    id: "quietmoney",
    name: "Quiet Money",
    managerId: "quietmoney",
    focus: "utilities",
    profitFee: 12,
    verified: false,
    freeSol: 21.7,
    depositedSol: 58.3,
    earningsSol: 2.2,
    volumeSol: 710,
    points: 388,
    dayChangePct: 0.4,
    age: 39,
    backerCount: 7,
    positions: [
      position({ token: 17, cost: 9.4, exit: 13.6, held: 96, entryMc: 460_000, markMc: 668_000 }),
      position({ token: 20, cost: 6.0, exit: 5.7, held: 52, entryMc: 175_000, markMc: 166_000 }),
      position({ token: 13, cost: 4.8, held: 20, entryMc: 240_000, markMc: 259_000 }),
    ],
  },
  {
    id: "kellerkind",
    name: "Kellerkind",
    managerId: "kellerkind",
    focus: "memes",
    profitFee: 25,
    verified: true,
    freeSol: 2.94,
    depositedSol: 44.1,
    earningsSol: 5.9,
    volumeSol: 1340,
    points: 341,
    dayChangePct: 27.6,
    age: 31,
    backerCount: 14,
    positions: [
      position({ token: 8, cost: 3.1, exit: 16.4, held: 8, entryMc: 22_000, markMc: 133_000 }),
      position({ token: 19, cost: 4.7, exit: 1.9, held: 2, entryMc: 780_000, markMc: 302_000 }),
      position({ token: 4, cost: 5.2, exit: 9.1, held: 17, entryMc: 68_000, markMc: 121_000 }),
      position({ token: 11, cost: 2.8, held: 1, entryMc: 44_000, markMc: 97_000 }),
    ],
  },
  {
    id: "brasssection",
    name: "Brass Section",
    managerId: "brasssection",
    focus: "everything",
    profitFee: 20,
    verified: false,
    freeSol: 12.06,
    depositedSol: 36.8,
    earningsSol: 1.4,
    volumeSol: 520,
    points: 247,
    dayChangePct: -4.8,
    age: 27,
    backerCount: 6,
    positions: [
      position({ token: 21, cost: 5.4, exit: 8.2, held: 44, entryMc: 110_000, markMc: 165_000 }),
      position({ token: 5, cost: 4.1, exit: 3.3, held: 16, entryMc: 260_000, markMc: 208_000 }),
      position({ token: 14, cost: 3.9, held: 7, entryMc: 152_000, markMc: 143_000 }),
    ],
  },
  {
    id: "ferris",
    name: "Ferris",
    managerId: "ferris",
    focus: "memes",
    profitFee: 15,
    verified: false,
    freeSol: 6.52,
    depositedSol: 29.4,
    earningsSol: 0.9,
    volumeSol: 410,
    points: 178,
    dayChangePct: 8.3,
    age: 22,
    backerCount: 5,
    positions: [
      position({ token: 0, cost: 4.6, exit: 7.7, held: 21, entryMc: 58_000, markMc: 96_000 }),
      position({ token: 18, cost: 3.2, exit: 2.4, held: 10, entryMc: 190_000, markMc: 143_000 }),
      position({ token: 7, cost: 2.9, held: 3, entryMc: 77_000, markMc: 88_000 }),
    ],
  },
  {
    id: "lowfloat",
    name: "Low Float Club",
    managerId: "lowfloat",
    focus: "memes",
    profitFee: 25,
    verified: true,
    freeSol: 1.88,
    depositedSol: 22.6,
    earningsSol: 2.7,
    volumeSol: 630,
    points: 142,
    dayChangePct: -18.2,
    age: 19,
    backerCount: 8,
    positions: [
      position({ token: 3, cost: 3.8, exit: 11.2, held: 5, entryMc: 31_000, markMc: 92_000 }),
      position({ token: 16, cost: 4.4, exit: 1.1, held: 2, entryMc: 900_000, markMc: 224_000 }),
      position({ token: 12, cost: 2.6, held: 4, entryMc: 61_000, markMc: 54_000 }),
    ],
  },
  {
    id: "marzipan",
    name: "Marzipan",
    managerId: "marzipan",
    focus: "utilities",
    profitFee: 10,
    verified: false,
    freeSol: 8.9,
    depositedSol: 18.2,
    earningsSol: 0.4,
    volumeSol: 240,
    points: 96,
    dayChangePct: 2.7,
    age: 16,
    backerCount: 4,
    positions: [
      position({ token: 19, cost: 5.1, exit: 6.9, held: 72, entryMc: 330_000, markMc: 448_000 }),
      position({ token: 1, cost: 3.4, held: 12, entryMc: 118_000, markMc: 124_000 }),
    ],
  },
  {
    id: "ninelives",
    name: "Nine Lives",
    managerId: "ninelives",
    focus: "everything",
    profitFee: 20,
    verified: false,
    freeSol: 3.44,
    depositedSol: 14.8,
    earningsSol: 0.6,
    volumeSol: 310,
    points: 71,
    dayChangePct: -6.5,
    age: 13,
    backerCount: 3,
    positions: [
      position({ token: 10, cost: 3.9, exit: 6.4, held: 28, entryMc: 84_000, markMc: 137_000 }),
      position({ token: 6, cost: 2.7, exit: 1.6, held: 8, entryMc: 220_000, markMc: 131_000 }),
    ],
  },
  {
    id: "coldtable",
    name: "Cold Table",
    managerId: "coldtable",
    focus: "utilities",
    profitFee: 15,
    verified: false,
    freeSol: 5.6,
    depositedSol: 11.2,
    earningsSol: 0.2,
    volumeSol: 160,
    points: 44,
    dayChangePct: 0.9,
    age: 11,
    backerCount: 3,
    positions: [
      position({ token: 13, cost: 4.2, exit: 5.1, held: 55, entryMc: 270_000, markMc: 327_000 }),
      position({ token: 21, cost: 2.2, held: 6, entryMc: 95_000, markMc: 101_000 }),
    ],
  },
  {
    id: "longweekend",
    name: "Long Weekend",
    managerId: "longweekend",
    focus: "memes",
    profitFee: 18,
    verified: false,
    freeSol: 2.1,
    depositedSol: 8.4,
    earningsSol: 0.1,
    volumeSol: 120,
    points: 26,
    dayChangePct: -9.1,
    age: 9,
    backerCount: 2,
    positions: [
      position({ token: 15, cost: 3.1, exit: 4.0, held: 19, entryMc: 47_000, markMc: 61_000 }),
      position({ token: 9, cost: 2.4, held: 2, entryMc: 130_000, markMc: 118_000 }),
    ],
  },
  {
    id: "dachboden",
    name: "Dachboden",
    managerId: "dachboden",
    focus: "everything",
    profitFee: 22,
    verified: false,
    freeSol: 1.42,
    depositedSol: 6.1,
    earningsSol: 0.05,
    volumeSol: 78,
    points: 14,
    dayChangePct: 4.4,
    age: 7,
    backerCount: 2,
    positions: [
      position({ token: 2, cost: 2.6, exit: 3.2, held: 14, entryMc: 72_000, markMc: 89_000 }),
    ],
  },
  {
    id: "tabularasa",
    name: "Tabula Rasa",
    managerId: "tabularasa",
    focus: "utilities",
    profitFee: 15,
    verified: false,
    freeSol: 4.0,
    depositedSol: 4.0,
    earningsSol: 0,
    volumeSol: 0,
    points: 0,
    dayChangePct: 0,
    age: 5,
    backerCount: 1,
    positions: [],
  },
  {
    id: "feral",
    name: "Feral Capital",
    managerId: "feral",
    focus: "memes",
    profitFee: 25,
    verified: false,
    freeSol: 0.9,
    depositedSol: 3.2,
    earningsSol: 0,
    volumeSol: 44,
    points: -6,
    dayChangePct: -22.4,
    age: 4,
    backerCount: 1,
    positions: [
      position({ token: 11, cost: 2.3, exit: 1.1, held: 3, entryMc: 340_000, markMc: 162_000 }),
    ],
  },
  {
    id: "plinth",
    name: "Plinth",
    managerId: "plinth",
    focus: "utilities",
    profitFee: 12,
    verified: false,
    freeSol: 2.5,
    depositedSol: 2.5,
    earningsSol: 0,
    volumeSol: 0,
    points: 0,
    dayChangePct: 0,
    age: 3,
    backerCount: 0,
    positions: [],
  },
  {
    id: "gutterball",
    name: "Gutterball",
    managerId: "gutterball",
    focus: "memes",
    profitFee: 20,
    verified: false,
    freeSol: 0.4,
    depositedSol: 1.8,
    earningsSol: 0,
    volumeSol: 26,
    points: -11,
    dayChangePct: -31.7,
    age: 3,
    backerCount: 1,
    positions: [
      position({ token: 14, cost: 1.4, exit: 0.4, held: 1, entryMc: 210_000, markMc: 61_000 }),
    ],
  },
  {
    id: "bleedslower",
    name: "Bleed Slower",
    managerId: "bleedslower",
    focus: "everything",
    profitFee: 15,
    verified: false,
    freeSol: 1.1,
    depositedSol: 1.1,
    earningsSol: 0,
    volumeSol: 0,
    points: 0,
    dayChangePct: 0,
    age: 2,
    backerCount: 0,
    positions: [],
  },
  {
    id: "anvil",
    name: "Anvil",
    managerId: "anvil",
    focus: "utilities",
    profitFee: 15,
    verified: false,
    freeSol: 0,
    depositedSol: 0,
    earningsSol: 0,
    volumeSol: 0,
    points: 0,
    dayChangePct: 0,
    age: 1,
    backerCount: 0,
    positions: [],
  },
];

/**
 * The long tail.
 *
 * Most books on any open floor are opened, admired for an afternoon and then
 * left empty. Showing only the busy ones would flatter the place and make the
 * explore page's pagination a lie, so the tail is here too.
 */
const TAIL_NAMES = [
  "My Book",
  "Untitled",
  "first try",
  "My Book",
  "test-book",
  "Rugproof",
  "My Book",
  "hausdemo",
  "Second Seat",
  "My Book",
  "Sandbox",
  "Halfway House",
  "My Book",
  "practice",
  "Backroom",
  "My Book",
  "night shift",
  "Attic",
  "My Book",
  "smallcaps",
  "The Broom Cupboard",
  "My Book",
  "vault-01",
  "Doorman",
  "My Book",
  "Ledger",
  "spare",
  "My Book",
  "Bell Curve",
  "Understudy",
  "My Book",
  "coldstart",
  "Draft",
  "My Book",
  "Overflow",
  "Rehearsal",
];

const NOW = Date.UTC(2026, 7, 29, 9, 0, 0);
const DAY = 86_400_000;

function fromSeed(seed: Seed): Vault {
  return {
    id: seed.id,
    name: seed.name,
    managerId: seed.managerId,
    focus: seed.focus,
    profitFee: seed.profitFee,
    verified: seed.verified,
    freeSol: seed.freeSol,
    depositedSol: seed.depositedSol,
    earningsSol: seed.earningsSol,
    volumeSol: seed.volumeSol,
    points: seed.points,
    dayChangePct: seed.dayChangePct,
    openedAt: NOW - seed.age * DAY,
    investors: backers(seed.id, seed.backerCount, seed.depositedSol * 0.72),
    positions: seed.positions,
  };
}

function tailVault(name: string, index: number): Vault {
  const id = `tail-${index.toString().padStart(2, "0")}`;
  const next = rng(`tail:${id}`);
  const fee = [10, 15, 15, 15, 20, 25][Math.floor(next() * 6)];
  const focus: Vault["focus"] = (["memes", "utilities", "everything"] as const)[
    Math.floor(next() * 3)
  ];
  const free = next() < 0.7 ? 0 : round(next() * 1.4, 3);
  return {
    id,
    name,
    // The tail is run by wallets that never registered a handle.
    managerId: "",
    focus,
    profitFee: fee,
    verified: false,
    freeSol: free,
    depositedSol: free,
    earningsSol: 0,
    volumeSol: 0,
    points: 0,
    dayChangePct: 0,
    openedAt: NOW - Math.floor(next() * 60) * DAY,
    investors: [],
    positions: [],
  };
}

/** Wallets behind the unnamed tail, so those rows still have an owner. */
const tailWallets = new Map(
  TAIL_NAMES.map((_, i) => [
    `tail-${i.toString().padStart(2, "0")}`,
    address(`tailowner:${i}`),
  ]),
);

export function tailWallet(vaultId: string): string | undefined {
  return tailWallets.get(vaultId);
}

export const vaults: Vault[] = [
  ...SEEDS.map(fromSeed),
  ...TAIL_NAMES.map(tailVault),
];
