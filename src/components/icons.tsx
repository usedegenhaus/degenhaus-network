/**
 * Line icons, drawn rather than fetched.
 *
 * All of them share one geometry: a 24-unit box, 1.75 stroke, round caps, and
 * `currentColor` — so a row of them sits on one optical baseline and inherits
 * whatever colour the link around it has. The two brand marks (X, GitHub) are
 * filled shapes because that is the only way they read at 16px.
 */

type IconProps = {
  size?: number;
  className?: string;
};

function box(size: number, className?: string) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true as const,
    focusable: "false" as const,
    className,
  };
}

export function XIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...box(size, className)} fill="currentColor">
      <path d="M13.86 10.47 20.14 3h-1.49l-5.45 6.49L8.85 3H3.6l6.59 9.4L3.6 21h1.49l5.76-6.86L15.15 21h5.25l-6.83-9.75Zm-2.04 2.43-.67-.94L5.62 4.1h2.29l4.29 6.02.67.94 5.58 7.82h-2.28l-4.55-6.38Z" />
    </svg>
  );
}

export function GitHubIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...box(size, className)} fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48l-.01-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.5 9.5 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85l-.01 2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

/*
  The Streamflow mark — three offset bars forming an S. Same glyph the
  rentapi.org build links with, so a Streamflow link looks the same across
  everything in this folder. Each bar is 24 x 6 inside the 24-square; the 1.25
  gap and the 1.75 top offset are what keep it from reading as a hamburger.
*/
export function StreamflowIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...box(size, className)} fill="currentColor">
      <path
        d="M 6.027 0 C 2.698 0 0 2.687 0 6 L 18 6 C 21.314 6 24 3.314 24 0 Z"
        transform="translate(0 1.75)"
      />
      <path
        d="M 18.175 0 L 0 0 C 0 3.259 2.608 6 5.825 6 L 24 6 C 24 2.742 21.392 0 18.175 0 Z"
        transform="translate(0 9)"
      />
      <path
        d="M 6.027 0 C 2.698 0 0 2.687 0 6 L 6 6 C 9.314 6 12 3.314 12 0 Z"
        transform="translate(0 16.25)"
      />
    </svg>
  );
}

export function CopyIcon({ size = 14, className }: IconProps) {
  return (
    <svg
      {...box(size, className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

export function CheckIcon({ size = 14, className }: IconProps) {
  return (
    <svg
      {...box(size, className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4 12.5 5.5 5.5L20 6.5" />
    </svg>
  );
}
