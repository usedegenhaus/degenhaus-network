/**
 * A seat plate.
 *
 * The house's one ornament, and it carries information: a book's rank is a
 * numbered plate, struck in the house green for the front row and graphite for
 * everyone else. Because it is the same object on every page, a seat can be
 * recognised before the number is read.
 */
export function Plate({
  seat,
  size = "sm",
}: {
  seat: number;
  size?: "sm" | "lg";
}) {
  const front = seat <= 3;
  return (
    <span
      className={`plate${front ? "" : " plate-cold"}${size === "lg" ? " plate-lg" : ""}`}
      title={`Seat ${seat} on the floor`}
    >
      {seat}
    </span>
  );
}
