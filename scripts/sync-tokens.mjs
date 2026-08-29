/**
 * Resolve the floor's tokens from the chain, at build time.
 *
 *   node scripts/sync-tokens.mjs
 *
 * For each mint in src/config/mints.ts this reads the Metaplex metadata
 * account over RPC, follows its off-chain `uri` to the token's own JSON,
 * downloads the image it names, converts it to webp, and writes the result
 * into src/data/tokens.generated.ts. Market figures come from DexScreener in
 * one batched call afterwards.
 *
 * It runs here rather than in the browser on purpose. Resolving twenty-odd
 * tokens per page load would mean an RPC round trip and two gateway fetches
 * each time, at the mercy of rate limits and whichever IPFS gateway is having
 * a bad day. Doing it once, committing the results, and shipping local webp
 * files keeps the floor fast and keeps it up even when a gateway is not.
 *
 * The chain is the authority for identity. A mint that does not resolve is
 * reported and left out rather than guessed at — the whole point is that these
 * are the real tokens, so a token the chain will not confirm has no business
 * on the floor.
 *
 * Set SOLANA_RPC_URL to use your own endpoint. The public one works for a run
 * this small but is rate limited, so it retries and paces itself.
 */

import { Buffer } from "node:buffer";
import { execFile } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import path from "node:path";
import { PublicKey } from "@solana/web3.js";

const run = promisify(execFile);

const RPC = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
const MPL = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
const OUT_IMAGES = "public/images/tokens";
const OUT_DATA = "src/data/tokens.generated.ts";
const DEXSCREENER = "https://api.dexscreener.com/latest/dex/tokens";

/* ------------------------------------------------------------------ */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rpc(method, params, attempt = 0) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });

  // The public endpoint answers 429 under any real load. Back off rather than
  // treating a rate limit as a missing token.
  if (res.status === 429 && attempt < 5) {
    await sleep(600 * 2 ** attempt);
    return rpc(method, params, attempt + 1);
  }
  if (!res.ok) throw new Error(`RPC ${res.status}`);

  const body = await res.json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
}

function metadataPda(mint) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("metadata"), MPL.toBuffer(), new PublicKey(mint).toBuffer()],
    MPL,
  )[0];
}

/**
 * Metaplex Metadata, read by hand.
 *
 * Layout: key(1) updateAuthority(32) mint(32) then borsh strings, each a
 * u32 length followed by its bytes. The strings are fixed-width on chain and
 * padded with nulls, which is what the trim is for.
 */
function parseMetadata(buf) {
  let at = 1 + 32 + 32;
  const str = () => {
    const len = buf.readUInt32LE(at);
    at += 4;
    const s = buf.subarray(at, at + len).toString("utf8");
    at += len;
    return s.replace(/\0+$/, "").trim();
  };
  return { name: str(), symbol: str(), uri: str() };
}

/**
 * Every URL worth trying for one stored URI, best first.
 *
 * Token metadata points at IPFS in half a dozen shapes and no single gateway
 * serves all of them reliably — a token whose image is fine can look broken
 * because one gateway happens to be down. So each candidate gets a list, and
 * the first that answers wins.
 */
function candidates(uri) {
  if (!uri) return [];
  const out = [];
  const viaGateways = (cid, path = "") => {
    out.push(`https://ipfs.io/ipfs/${cid}${path}`);
    out.push(`https://cloudflare-ipfs.com/ipfs/${cid}${path}`);
    out.push(`https://${cid}.ipfs.dweb.link${path}`);
    out.push(`https://gateway.pinata.cloud/ipfs/${cid}${path}`);
  };

  if (uri.startsWith("ipfs://")) {
    const rest = uri.slice("ipfs://".length).replace(/^ipfs\//, "");
    const [cid, ...seg] = rest.split("/");
    viaGateways(cid, seg.length ? `/${seg.join("/")}` : "");
    return out;
  }

  // A bare CID host with no path, which no gateway serves as written.
  const bare = uri.match(/^https?:\/\/([a-z0-9]+)\.ipfs\/?$/i);
  if (bare) {
    viaGateways(bare[1]);
    return out;
  }

  out.push(uri);
  // A gateway URL that is down still tells us the CID, so try the others too.
  const known = uri.match(/\/ipfs\/([A-Za-z0-9]+)(\/[^?#]*)?/);
  if (known) viaGateways(known[1], known[2] ?? "");
  return out;
}

/** The first candidate that answers, or null. */
async function firstThatAnswers(uri, take) {
  for (const url of candidates(uri)) {
    try {
      return await take(url);
    } catch {
      // Try the next gateway.
    }
  }
  return null;
}

async function fetchJson(uri, ms = 15000) {
  const ctl = AbortSignal.timeout(ms);
  const res = await fetch(uri, { signal: ctl });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

async function download(uri, ms = 20000) {
  const res = await fetch(uri, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/* ------------------------------------------------------------------ */

async function resolveOne(entry) {
  const { mint, slug } = entry;
  const account = await rpc("getAccountInfo", [
    metadataPda(mint).toBase58(),
    { encoding: "base64" },
  ]);
  if (!account?.value) throw new Error("no metadata account on chain");

  const meta = parseMetadata(Buffer.from(account.value.data[0], "base64"));
  if (!meta.symbol && !meta.name) throw new Error("metadata has no name");

  const json = await firstThatAnswers(meta.uri, fetchJson);
  if (!json) console.log(`    · off-chain json unreachable on every gateway`);
  const image = json ? (json.image ?? json.image_url ?? null) : null;

  let logo = null;
  if (image) {
    try {
      const bytes = await firstThatAnswers(image, download);
      if (!bytes) throw new Error("image unreachable on every gateway");
      const tmp = path.join("/tmp", `dh-${slug}.bin`);
      await writeFile(tmp, bytes);
      await mkdir(OUT_IMAGES, { recursive: true });
      await run("npx", [
        "--yes", "sharp-cli",
        "-i", tmp,
        "-o", path.join(OUT_IMAGES, `${slug}.webp`),
        "--format", "webp", "--quality", "90",
        "resize", "128", "128",
      ]);
      await rm(tmp, { force: true });
      logo = `/images/tokens/${slug}.webp`;
    } catch (e) {
      console.log(`    · image not usable (${e.message.split("\n")[0]})`);
    }
  }

  return {
    mint,
    slug,
    name: meta.name || meta.symbol,
    symbol: (meta.symbol || meta.name).replace(/^\$/, ""),
    logo,
  };
}

/**
 * Price and market cap, taken as the median across a token's pairs.
 *
 * The first version took whichever pair reported the deepest liquidity, and a
 * single fake pool put RAY on the floor at two quadrillion dollars. Depth is
 * self-reported and trivially faked; the middle of several independent pools
 * is not. So: keep every Solana pair that reports a plausible figure, sort,
 * take the middle one. One liar cannot move a median.
 *
 * The ceiling is a second guard rather than the main one. Nothing on Solana is
 * worth a trillion dollars, so a figure above it is a broken pool, not news.
 */
const SANE_CEILING_USD = 1e12;

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

async function market(mints) {
  const seen = new Map(); // mint -> { caps: number[], prices: number[] }
  for (let i = 0; i < mints.length; i += 8) {
    const batch = mints.slice(i, i + 8);
    try {
      const body = await fetchJson(`${DEXSCREENER}/${batch.join(",")}`, 20000);
      for (const pair of body.pairs ?? []) {
        if (pair.chainId !== "solana") continue;
        // Only the base side of a pair carries that token's own price.
        const mint = pair.baseToken?.address;
        if (!mint || !batch.includes(mint)) continue;

        const price = Number(pair.priceUsd ?? 0);
        const cap = Number(pair.marketCap ?? pair.fdv ?? 0);
        if (!Number.isFinite(price) || price <= 0) continue;

        const row = seen.get(mint) ?? { caps: [], prices: [] };
        row.prices.push(price);
        if (Number.isFinite(cap) && cap > 0 && cap < SANE_CEILING_USD) {
          row.caps.push(cap);
        }
        seen.set(mint, row);
      }
    } catch (e) {
      console.log(`  market data batch failed: ${e.message}`);
    }
    await sleep(400);
  }

  const out = new Map();
  for (const [mint, row] of seen) {
    out.set(mint, {
      priceUsd: median(row.prices),
      marketCapUsd: median(row.caps),
      pairs: row.prices.length,
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */

const source = await readFile("src/config/mints.ts", "utf8");
const MINTS = [...source.matchAll(/mint:\s*"([^"]+)",\s*slug:\s*"([^"]+)"/g)].map(
  (m) => ({ mint: m[1], slug: m[2] }),
);

console.log(`Resolving ${MINTS.length} mints against ${new URL(RPC).host}\n`);

const resolved = [];
const failed = [];
for (const entry of MINTS) {
  process.stdout.write(`  ${entry.slug.padEnd(10)} `);
  try {
    const token = await resolveOne(entry);
    resolved.push(token);
    console.log(`${token.symbol.padEnd(10)} ${token.logo ? "logo ok" : "no logo"}`);
  } catch (e) {
    failed.push({ ...entry, why: e.message });
    console.log(`FAILED — ${e.message}`);
  }
  await sleep(250);
}

console.log("\nFetching market figures…");
const figures = await market(resolved.map((t) => t.mint));

const rows = resolved.map((t) => {
  const m = figures.get(t.mint);
  return {
    ...t,
    priceUsd: m?.priceUsd ?? 0,
    marketCapUsd: Math.round(m?.marketCapUsd ?? 0),
  };
});

const stamp = new Date().toISOString();
const file = `/**
 * The floor's tokens, resolved from the chain.
 *
 * GENERATED — do not edit. Run \`node scripts/sync-tokens.mjs\` to refresh.
 *
 * Identity (name, symbol, image) is read from each token's Metaplex metadata
 * account and its own off-chain JSON, so these are the tokens as they describe
 * themselves on Solana rather than as anybody here imagined them. Market
 * figures are a snapshot from DexScreener at the time of the run.
 *
 * Resolved at: ${stamp}
 * Endpoint:    ${new URL(RPC).host}
 */

export interface ChainToken {
  mint: string;
  name: string;
  symbol: string;
  /** Local webp, converted from the image the token's own metadata names. */
  logo: string | null;
  /** USD, at the time of the run above. */
  priceUsd: number;
  marketCapUsd: number;
}

export const CHAIN_TOKENS: ChainToken[] = ${JSON.stringify(
  rows.map(({ slug, ...rest }) => rest), // eslint-disable-line no-unused-vars
  null,
  2,
)};
`;

await writeFile(OUT_DATA, file);

console.log(`\nWrote ${rows.length} tokens to ${OUT_DATA}`);
console.log(`  with a logo:      ${rows.filter((r) => r.logo).length}`);
console.log(`  with a market cap: ${rows.filter((r) => r.marketCapUsd > 0).length}`);
const odd = rows.filter((r) => r.marketCapUsd >= SANE_CEILING_USD);
if (odd.length) {
  console.log(`  IMPLAUSIBLE, please check: ${odd.map((r) => r.symbol).join(", ")}`);
}
if (failed.length) {
  console.log(`\n${failed.length} did not resolve and were left out:`);
  for (const f of failed) console.log(`  ${f.slug} (${f.mint}) — ${f.why}`);
}
