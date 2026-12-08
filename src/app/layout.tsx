import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { QueryProvider } from "../providers/query-provider";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Bhutanese Marketplace: trusted help in the community",
    template: "%s | Bhutanese Marketplace",
  },
  description:
    "Find food, rides, tutoring and more from people the Bhutanese community in Australia vouches for. List your own service for free.",
  openGraph: {
    title: "Bhutanese Marketplace",
    description: "Buy, sell and find trusted help from the Bhutanese community across Australia.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafafa",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
