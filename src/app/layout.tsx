import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { brand } from "@/config/brand";
import { token } from "@/config/token";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WalletModal } from "@/components/WalletButton";
import { WalletProvider } from "@/lib/wallet";
import "./globals.css";

/*
  Three faces, three jobs. Bricolage carries the name and the headings; Inter
  Tight does the reading; JetBrains Mono holds every figure so a column of
  numbers lines up on the decimal point.
*/
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const sans = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter-tight",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const description =
  `${brand.name} is a Solana trading floor where anyone can run a book or ` +
  "back one. Managers trade; backers share the upside and pay a fee only on " +
  "profit. Every action is signed by your own wallet.";

export const metadata: Metadata = {
  metadataBase: new URL(brand.url),
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s — ${brand.name}`,
  },
  description,
  applicationName: brand.name,
  keywords: [
    brand.name,
    token.ticker,
    "Solana",
    "trading vault",
    "copy trading",
    "profit fee",
  ],
  icons: {
    icon: [{ url: "/favicon.webp", type: "image/webp" }],
    apple: [{ url: "/images/logo-square.webp" }],
  },
  openGraph: {
    type: "website",
    url: brand.url,
    siteName: brand.name,
    title: `${brand.name} — ${brand.tagline}`,
    description,
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 630,
        alt: `${brand.name} — ${brand.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@usedegenhaus",
    creator: "@usedegenhaus",
    title: `${brand.name} — ${brand.tagline}`,
    description,
    images: ["/images/og-image.webp"],
  },
  alternates: { canonical: brand.url },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        <WalletProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WalletModal />
        </WalletProvider>
      </body>
    </html>
  );
}
