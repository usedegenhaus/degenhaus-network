# Degenhaus.fund

A trading floor where anyone can run a book and anyone can back one. Managers
trade, backers share the upside, and the manager's fee comes out of gains only —
never out of principal.

Sign in from **Solana**, **Robinhood Chain** or **BNB Chain**.

Live at [degenhaus.fund](https://degenhaus.fund) · `$DEGENHAUS`

## What it does

- **The floor** — every book in the house, ranked by what it has actually
  returned on closed positions rather than by how much money it holds.
- **Back a book** — put money behind a manager and share in everything they open
  afterwards. Withdraw principal freely; bank or compound profit, where the fee
  applies.
- **Run a book** — open one, fund it, buy by pasting a token address, sell a
  slice or the lot. The profit fee is fixed the moment the book opens, so nobody
  who backed you at 15% wakes up on 25%.
- **Signed, action by action** — connecting proves the address is yours. Every
  action afterwards asks the wallet again for a statement naming that one
  action, and the server checks the signature against the statement it wrote.
- **Three chains, one interface** — Solana signs ed25519 through Wallet
  Standard; Robinhood Chain and BNB Chain sign secp256k1 through
  `personal_sign`, discovered by EIP-6963. The chain is read from the wallet
  and written into the statement rather than assumed. The floor itself is
  denominated in SOL whichever wallet you arrive with.

Balances are paper: no SOL is transferred, held or custodied, and the house
holds no key to anybody's wallet. The signing is real; the money is not. The
interface says so on every screen that shows a balance.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS v4 |
| Wallets | Wallet Standard (Solana) and EIP-6963 (EVM) — no per-wallet SDKs |
| Signatures | ed25519 via `tweetnacl`; secp256k1 recovery via `viem` |
| State | HMAC-signed httpOnly cookies. No database |

## Running it

```bash
npm install
npm run dev
```

`AUTH_SECRET` signs the session and desk cookies. Development falls back to a
known string; **production refuses to start without one**, because any default
committed here would be readable by anyone and would let them forge a session
for any address.

```bash
# at least 32 characters
AUTH_SECRET=$(openssl rand -hex 32)
```

Set it in the deployment environment before the first deploy, then:

```bash
npm run build
npm start
```

## Layout

```
src/
  app/            routes — floor, explore, book, my book, backing,
                  open trades, profile, docs, and the API handlers
  components/     the seat plate, book rows, signed-action controls
  config/         brand, token and chain constants — one place per name
  data/           the seeded floor, and everything derived from it
  lib/            wallet discovery, sign-in, tickets, desk state
```

Two files are worth knowing about before changing anything else:

- `src/lib/tickets.ts` — the statements a wallet is asked to sign. Change the
  wording and you change what people are agreeing to.
- `src/data/seed.ts` — the floor itself. Swap it for a live feed and nothing
  above it has to change; everything else reads the shapes in `data/types.ts`.
- `src/config/chains.ts` — the chains, and the one field deliberately left
  unset: Robinhood Chain's EIP-155 id. It is read from the wallet at sign-in
  instead, because a wrong constant would put a false claim in front of
  somebody about to sign. Fill it in only once confirmed.

## Token

`$DEGENHAUS` is the house token. The mint in `src/config/token.ts` is a placeholder
until launch, and `token.live` is `false` — which is why the footer says the
token is not trading rather than linking to a market that does not exist. Set
the real mint and flip that flag and every market link follows.

## Refreshing the floor's tokens

The tokens on the floor are real Solana mints. Their name, symbol, logo and
market cap are resolved from each token's own Metaplex metadata account and
written into `src/data/tokens.generated.ts`, with the logos converted to webp
under `public/images/tokens/`:

```bash
node scripts/sync-tokens.mjs
```

It runs at build time, not in the browser: resolving twenty tokens per page load
would mean an RPC round trip and two gateway fetches each time, at the mercy of
rate limits and whichever IPFS gateway is having a bad day.

The public Solana endpoint is the default and works for a run this size. Point
it at your own to go faster:

```bash
SOLANA_RPC_URL="https://…" node scripts/sync-tokens.mjs
```

Add or remove mints in `src/config/mints.ts`. A mint the chain has no metadata
for is reported and left out rather than guessed at, and market figures are
taken as the **median** across a token's pools — one faked pool once put a token
on the floor at two quadrillion dollars, and a median cannot be moved by a
single liar.

**The trades are not real.** The tokens are; the books, fills and figures
attached to them are fixed data. Both facts are stated on the docs page.

## Deploying to Vercel

Import the repository, keep the detected Next.js preset, and set one
environment variable before the first deploy:

| Variable | Value | Scope |
|---|---|---|
| `AUTH_SECRET` | 32+ random characters (`openssl rand -hex 32`) | Production, Preview, Development |

`vercel.json` pins the framework, the install command and a small set of
response headers. Nothing else needs configuring: there is no database, no
queue and no external API key.

**Without `AUTH_SECRET` the production build starts and then refuses to serve**
— that is deliberate, not a bug. Sessions and desk state are HMAC-signed, and a
default committed to a public repository would let anyone forge a session for
any address.

Point the domain at the deployment afterwards. If DNS runs through Cloudflare,
the record must be **DNS only** — proxying it breaks the deployment check.

## Licence

MIT.
