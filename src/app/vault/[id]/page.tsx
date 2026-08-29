import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { book, floor } from "@/data/floor";
import { VaultView } from "./VaultView";

/** Every book is known at build time, so every page can be. */
export function generateStaticParams() {
  return floor.map((b) => ({ id: b.vault.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const found = book(id);
  if (!found) return { title: "No such book" };

  const who = found.manager ? `@${found.manager.handle}` : "an unnamed wallet";
  return {
    title: found.vault.name,
    description:
      `${found.vault.name} is seat ${found.seat} on the DegenHaus floor, run by ` +
      `${who} at a ${found.vault.profitFee}% profit fee.`,
  };
}

export default async function VaultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const found = book(id);
  if (!found) notFound();
  return <VaultView id={id} />;
}
