import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { houseRules, token } from "@/config/token";

export const metadata: Metadata = {
  title: "How the house works",
  description:
    "What Degenhaus is, what a signature does and does not authorise, how the profit fee works, and what the house does not hold.",
};

/**
 * The manual.
 *
 * Written as answers rather than features, in the order someone actually asks
 * them, and blunt about the two things that matter most: what the house does
 * not hold, and what a signature does not authorise.
 */

const SECTIONS = [
  { id: "what", n: 1, title: "What this is" },
  { id: "signing", n: 2, title: "Signing in, on three chains" },
  { id: "backing", n: 3, title: "Backing a book" },
  { id: "running", n: 4, title: "Running a book" },
  { id: "fees", n: 5, title: "The fee, exactly" },
  { id: "seats", n: 6, title: "How seats are ranked" },
  { id: "paper", n: 7, title: "Paper, and what is real" },
  { id: "risk", n: 8, title: "Risk, in plain words" },
  { id: "token", n: 9, title: "The house token" },
];

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-[46rem] px-4 py-10 sm:px-6">
      <Image
        src="/images/cover.webp"
        alt={`${brand.name} — ${brand.tagline}`}
        width={1500}
        height={500}
        priority
        className="mb-8 w-full rounded-lg border border-[var(--line-soft)]"
      />
      <p className="eyebrow">Docs</p>
      <h1 className="display mt-1 text-4xl">How the house works</h1>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-[var(--color-ash)]">
        {brand.name} is a floor of trading books on Solana. Somebody runs each
        book; anybody can back one. This page is the whole of it — nine
        sections, no fine print somewhere else.
      </p>

      <nav className="panel mt-6 grid gap-x-6 gap-y-1 p-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="flex items-baseline gap-2 py-1 text-[0.8125rem] text-[var(--color-ash)] transition-colors hover:text-neon"
          >
            <span className="tabular text-[0.6875rem] opacity-60">
              {String(s.n).padStart(2, "0")}
            </span>
            {s.title}
          </a>
        ))}
      </nav>

      <div className="mt-8 flex flex-col gap-8">
        <Section id="what" n={1} title="What this is">
          <p>
            Two roles, one floor. A <B>manager</B> runs a book and trades it. A{" "}
            <B>backer</B> puts money behind a book and shares in what it makes
            after that. Managers earn a cut of the gains they produce; backers
            keep the rest.
          </p>
          <p>
            One wallet may run one book. There is no application and no invite —
            open a book and it is on the floor from that moment, at the bottom,
            where every book starts.
          </p>
        </Section>

        <Section id="signing" n={2} title="Signing in, on three chains">
          <p>
            You can sign in from <B>Solana</B>, <B>Robinhood Chain</B> or{" "}
            <B>BNB Chain</B>. Whichever you use, connecting asks your wallet to
            sign one short statement — that proves the address is yours and
            opens a session. It is a{" "}
            <B>message signature, not a transaction</B>: nothing moves, and no
            network fee is paid.
          </p>
          <p>
            Solana wallets sign ed25519; the two EVM chains sign through
            <code className="tabular px-1 text-chalk">personal_sign</code>, and
            the house recovers the signer and checks it against the address you
            claimed. Your wallet is found by asking the browser what is
            installed, so whatever you have turns up — no wallet fights another
            for the connection.
          </p>
          <p>
            The chain is read from your wallet rather than assumed, and written
            into the statement you sign. The house does not hard-code a chain id
            it has not confirmed, because a wrong one would put a false claim in
            front of somebody about to sign.
          </p>
          <p>
            One thing to be clear about: the chain is <B>how you sign in</B>.
            The floor itself is denominated in SOL, and every book, figure and
            fee on it is quoted that way, whichever wallet you arrived with.
          </p>
          <p>
            A session says who you are. It does not say what you agreed to — so
            every action after it asks your wallet again, for a statement that
            names that one action in words: the amount, the book, the fee. Read
            what your wallet shows you. If the statement does not describe what
            you meant to do, refuse it.
          </p>
          <p>
            The house checks each signature against the statement it wrote
            itself, never against whatever the browser sends back. A signature
            over anything else authorises nothing.
          </p>
        </Section>

        <Section id="backing" n={3} title="Backing a book">
          <ol className="list-decimal space-y-2 pl-5 marker:text-[var(--color-ash)]">
            <li>
              Open the <Link href="/explore" className="text-neon">floor</Link>{" "}
              and read a book&apos;s closed trades. Its seat, its win rate and
              its average hold all come from those trades — not from how much
              money it holds.
            </li>
            <li>Enter an amount, sign the statement, and the stake is placed.</li>
            <li>
              You share in trades the manager opens <B>after</B> your stake
              lands. Later backers do not dilute earlier ones.
            </li>
            <li>
              <B>Withdraw</B> takes principal back, with no fee on it ever.{" "}
              <B>Bank</B> takes realised profit, which is where the fee applies.{" "}
              <B>Compound</B> turns that same profit into principal instead.
            </li>
          </ol>
        </Section>

        <Section id="running" n={4} title="Running a book">
          <ol className="list-decimal space-y-2 pl-5 marker:text-[var(--color-ash)]">
            <li>
              Open a book from{" "}
              <Link href="/trader" className="text-neon">
                My book
              </Link>
              . Give it a name, a lane, and your profit fee.
            </li>
            <li>
              Fund it. A book that holds nothing cannot trade — the buy box
              stays shut until there is something in it.
            </li>
            <li>
              Buy by pasting a token address and an amount. Sell a quarter, a
              half, or the lot. Every one of those is its own signed statement.
            </li>
            <li>
              The name and the lane can change later. <B>The fee cannot.</B> It
              is set the moment the book opens, so that nobody who backed you at
              15% wakes up on 25%.
            </li>
          </ol>
        </Section>

        <Section id="fees" n={5} title="The fee, exactly">
          <p>
            One fee exists: the manager&apos;s cut of profit, capped by the
            house at {houseRules.maxProfitFee}%. There is no management fee, no
            deposit minimum and no exit fee.
          </p>
          <p>
            It runs on a <B>high-water mark</B>. Your stake has a line it must
            clear before anything counts as profit, and that line only ever
            moves up. So a book that loses 20% and then makes 20% back charges
            you nothing — you are square, and being square is not a gain.
          </p>
          <p className="panel-flat p-3">
            <span className="eyebrow mb-1 block">Worked through</span>
            You back a book at 20% with 10 SOL. It runs to 13. Your profit is 3;
            banking it sends 0.6 to the manager and 2.4 to you. Your 10 of
            principal was never touched, and your line is now 10 again — the
            next 3 SOL of gain is charged from scratch, not twice.
          </p>
        </Section>

        <Section id="seats" n={6} title="How seats are ranked">
          <p>
            Every book has a numbered seat. Seats are ordered by house
            points, and points come from what a book has actually returned on
            closed positions — not from how much it holds, how many backers it
            has, or how long it has been open.
          </p>
          <p>
            That is why most of the floor sits at zero. A book that has never
            closed a position has not earned a number worth reading, and the
            house would rather show you an honest empty row than a flattering
            one.
          </p>
        </Section>

        <Section id="paper" n={7} title="Paper, and what is real">
          <p>
            Balances here are <B>paper</B>. The house does not transfer, hold or
            custody SOL, has no key to your wallet, and will never ask you for
            one. Nothing on this site can move funds out of your wallet, because
            nothing on this site has ever been given the ability to.
          </p>
          <p>
            The tokens are real, and that is worth being precise about. Every
            token on the floor is a live Solana mint; its name, symbol, logo and
            market cap are read from its own metadata account on chain.{" "}
            <B>The trades attached to them are not real.</B> Nobody here made
            that profit on that token — the books, the fills and the figures are
            fixed data shipped with the site so the interface has something
            honest-looking to be judged against. Read a row as a worked example,
            never as somebody&apos;s record.
          </p>
          <p>What is real is the signing. Specifically:</p>
          <ul className="list-disc space-y-1.5 pl-5 marker:text-[var(--color-ash)]">
            <li>
              Your wallet, discovered through Wallet Standard — whichever one
              you have installed.
            </li>
            <li>
              Every signature, checked with ed25519 against your address on the
              server.
            </li>
            <li>
              Every statement, written by the house before you sign and matched
              against your signature afterwards.
            </li>
            <li>
              Each token&apos;s identity and market cap, resolved from its
              Metaplex metadata account and refreshed by a build step rather
              than fetched while you read.
            </li>
            <li>
              The floor&apos;s books, trades and seats are the exception: fixed
              data, not a live feed, and not anybody&apos;s trading record.
            </li>
          </ul>
          <p>
            Open positions on your own book are marked from a stand-in that
            drifts over time. It is not a price feed and is not presented as
            one.
          </p>
        </Section>

        <Section id="risk" n={8} title="Risk, in plain words">
          <ul className="list-disc space-y-1.5 pl-5 marker:text-[var(--color-ash)]">
            <li>
              A win rate is a record, not a forecast. Seat one today has been
              seat forty before.
            </li>
            <li>
              Books here trade small, fast tokens. Most of them go to zero.
            </li>
            <li>
              Money in an open position is committed until the manager closes
              it.
            </li>
            <li>
              Never sign a statement you have not read. That holds everywhere,
              not only here.
            </li>
          </ul>
        </Section>

        <Section id="token" n={9} title="The house token">
          <div className="panel-flat flex items-center gap-3 p-3">
            <Image
              src="/images/tokens/degens.webp"
              alt={`The ${token.ticker} mark`}
              width={44}
              height={44}
              className="rounded-full"
            />
            <div>
              <p className="display text-base text-chalk">{token.ticker}</p>
              <p className="text-[0.75rem]">
                {token.name} · Solana ·{" "}
                {token.live ? "trading" : "not trading yet"}
              </p>
            </div>
          </div>
          <p>
            {token.ticker} is the token of the house. It is{" "}
            {token.live ? "trading" : (
              <B>not trading yet</B>
            )}
            , and the mint carried by this build is a placeholder until it
            launches — which is why the footer says so instead of linking to a
            market that is not there.
          </p>
          <p>
            Lockups and vesting, when there are any, live on{" "}
            <a
              href={brand.links.streamflow}
              target="_blank"
              rel="noreferrer noopener"
              className="text-neon"
            >
              Streamflow
            </a>
            . Announcements go out on{" "}
            <a
              href={brand.links.x}
              target="_blank"
              rel="noreferrer noopener"
              className="text-neon"
            >
              X
            </a>
            .
          </p>
        </Section>
      </div>

      <p className="mt-10 text-[0.75rem] text-[var(--color-ash)]">
        {brand.motto}
      </p>
    </div>
  );
}

function Section({
  id,
  n,
  title,
  children,
}: {
  id: string;
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="display flex items-baseline gap-3 text-xl">
        <span className="tabular text-sm text-neon">
          {String(n).padStart(2, "0")}
        </span>
        {title}
      </h2>
      <div className="mt-3 flex flex-col gap-3 text-[0.875rem] leading-relaxed text-[var(--color-ash)]">
        {children}
      </div>
    </section>
  );
}

function B({ children }: { children: React.ReactNode }) {
  return <strong className="font-semibold text-chalk">{children}</strong>;
}
