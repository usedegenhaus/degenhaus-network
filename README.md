# DegenHaus

A trading floor on Solana. Anyone can run a book; anyone can back one. Managers
trade, backers share the upside, and the manager's fee comes out of gains only —
never out of principal.

Live at [degenhaus.fund](https://degenhaus.fund) · `$DEGENS`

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

Balances are paper: no SOL is transferred, held or custodied, and the house
holds no key to anybody's wallet. The signing is real; the money is not. The
interface says so on every screen that shows a balance.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS v4 |
| Wallets | Wallet Standard — no per-wallet SDKs in the bundle |
| Signatures | ed25519 via `tweetnacl`, base58 via `bs58` |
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
  config/         brand and token constants — one place per name
  data/           the seeded floor, and everything derived from it
  lib/            wallet discovery, sign-in, tickets, desk state
```

Two files are worth knowing about before changing anything else:

- `src/lib/tickets.ts` — the statements a wallet is asked to sign. Change the
  wording and you change what people are agreeing to.
- `src/data/seed.ts` — the floor itself. Swap it for a live feed and nothing
  above it has to change; everything else reads the shapes in `data/types.ts`.

## Token

`$DEGENS` is the house token. The mint in `src/config/token.ts` is a placeholder
until launch, and `token.live` is `false` — which is why the footer says the
token is not trading rather than linking to a market that does not exist. Set
the real mint and flip that flag and every market link follows.

## Licence

MIT.
