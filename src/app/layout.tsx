import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { RegisterServiceWorker } from "../ui/RegisterServiceWorker";
import { VisitTracker } from "../analytics/VisitTracker";
import { Toaster } from "../ui/Toast";
import { QueryProvider } from "../providers/query-provider";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"),
  applicationName: "Bhutanese Marketplace",
  appleWebApp: { capable: true, title: "Marketplace", statusBarStyle: "default" },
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
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before React loads.
          This only ignores attribute differences on <body> itself; mismatches inside the page still show. */}
      <body className="min-h-full font-sans" suppressHydrationWarning>
        <QueryProvider>{children}</QueryProvider>
        <RegisterServiceWorker />
        <VisitTracker />
        <Toaster />
      </body>
    </html>
  );
}
