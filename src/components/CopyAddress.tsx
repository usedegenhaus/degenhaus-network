"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { brand } from "@/config/brand";
import { token } from "@/config/token";
import { CheckIcon, CopyIcon, GitHubIcon, StreamflowIcon, XIcon } from "@/components/icons";
import { shortAddress } from "@/lib/format";

/**
 * The contract address, as one press.
 *
 * A contract address exists to be pasted somewhere else, so the whole chip is
 * the button — there is no small target to hit beside the text. The label
 * shortens because a 44-character string cannot live in a navbar, but what
 * lands on the clipboard is always the address in full.
 */
export function CopyAddress({
  variant = "bar",
}: {
  /** `bar` sits in the navbar and footer; `block` is for a page body. */
  variant?: "bar" | "block";
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  // A pending "Copied" that fires after the chip has gone would set state on
  // nothing, so the timer is cleared on the way out.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token.mint);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard refused — a permissions prompt, or an insecure origin. The
      // title carries the full address so it can still be read and selected.
    }
  };

  const label = token.live
    ? `Copy the ${token.ticker} contract address`
    : `Copy the ${token.ticker} contract address. This mint is a placeholder until the token launches.`;

  return (
    <button
      type="button"
      onClick={() => void copy()}
      title={`${token.mint}\n\n${label}`}
      aria-label={label}
      className={`group flex shrink-0 items-center gap-1.5 rounded border border-[var(--line)] bg-[rgba(0,229,122,0.05)] transition-colors hover:border-neon ${
        variant === "bar" ? "h-7 px-1.5" : "h-9 px-2.5"
      }`}
    >
      <Image
        src="/images/tokens/degens.webp"
        alt=""
        width={variant === "bar" ? 14 : 18}
        height={variant === "bar" ? 14 : 18}
        className="rounded-full"
      />
      <span className="tabular text-[0.6875rem] text-neon">{token.ticker}</span>
      <span className="tabular text-[0.6875rem] text-[var(--color-ash)] group-hover:text-chalk">
        {shortAddress(token.mint, 4, 4)}
      </span>
      <span className={copied ? "text-neon" : "text-[var(--color-ash)]"}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </span>
      <span className="sr-only" role="status">
        {copied ? "Contract address copied" : ""}
      </span>
    </button>
  );
}

/**
 * X, Streamflow, GitHub.
 *
 * Icons rather than words, because three link labels in a navbar read as
 * navigation and these are not places inside the house. Each keeps its name in
 * an accessible label and a tooltip, so nothing depends on recognising a mark.
 */
export function SocialLinks({ size = 16 }: { size?: number }) {
  const links = [
    { href: brand.links.x, label: "X", Icon: XIcon },
    { href: brand.links.streamflow, label: "Streamflow", Icon: StreamflowIcon },
    { href: brand.links.github, label: "GitHub", Icon: GitHubIcon },
  ];

  return (
    <>
      {links.map(({ href, label, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          title={label}
          aria-label={`${brand.name} on ${label}`}
          className="grid h-7 w-7 shrink-0 place-items-center rounded text-[var(--color-ash)] transition-colors hover:bg-[rgba(0,229,122,0.08)] hover:text-neon"
        >
          <Icon size={size} />
        </a>
      ))}
    </>
  );
}
