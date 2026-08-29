import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[92rem] flex-col items-start gap-4 px-4 py-24 sm:px-6">
      <p className="eyebrow">No such room</p>
      <h1 className="display text-3xl">That page is not in the house.</h1>
      <p className="max-w-prose text-[var(--color-ash)]">
        The link may be old, or the book behind it may have been closed. The
        floor is still open.
      </p>
      <Link href="/" className="btn btn-brass mt-2">
        Back to the floor
      </Link>
    </div>
  );
}
