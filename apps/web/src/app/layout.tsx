import { appearanceInitScript, MonoriseFavicon } from "@monorise-team/ui";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "MonoriseAdmin: panel operatorów Monorise",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { colorScheme: "dark light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" className="dark" data-theme="mono" suppressHydrationWarning>
      <head>
        <MonoriseFavicon />
        {/* Zapisany tryb, motyw i tło przed pierwszym malowaniem, bez mignięcia */}
        <script dangerouslySetInnerHTML={{ __html: appearanceInitScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
