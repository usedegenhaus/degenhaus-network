import { Mark } from "@/components/Mark";

/**
 * A book's mark.
 *
 * The house mark with its skyline showing, because a book has a record over
 * time. Colour is derived from the book's id, so the same book wears the same
 * mark on every page without anybody choosing one.
 */
export function VaultMark({
  id,
  name,
  size = 36,
}: {
  id: string;
  name: string;
  size?: number;
}) {
  return <Mark label={name} seed={id} bars size={size} />;
}
