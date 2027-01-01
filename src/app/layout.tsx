import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "The Author's Library";
const tagline = process.env.NEXT_PUBLIC_SITE_TAGLINE ?? "Books for curious minds. Ideas that stay with you.";

export const metadata: Metadata = {
  title: { default: siteName, template: `%s · ${siteName}` },
  description: tagline,
  applicationName: siteName,
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#10283f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
