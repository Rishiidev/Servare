import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "Servare: keep what’s yours", template: "%s · Servare" },
  description: "Servare is a private, local-first app for your savings (gullaks), the money you owe and the money owed to you. No account, no cloud.",
  applicationName: "Servare",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Servare", statusBarStyle: "black-translucent" },
  openGraph: { title: "Servare", description: "Keep what’s yours. Savings and debts, privately on your device.", images: ["/brand/og.png"], type: "website" },
  formatDetection: { telephone: false },
  icons: { icon: [{ url: "/icons/favicon-64.png", sizes: "64x64", type: "image/png" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets us use iOS safe-area insets
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#92fe61" }, { media: "(prefers-color-scheme: dark)", color: "#0d1511" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
