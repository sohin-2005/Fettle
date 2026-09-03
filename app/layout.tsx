import type { Metadata } from "next";
import { Outfit, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { APP_NAME } from "@/lib/constants";

/**
 * Fonts are self-hosted at build time by next/font instead of being pulled
 * from fonts.googleapis.com at runtime: one less render-blocking round trip,
 * no flash of fallback text, and no third-party request from the browser.
 */
const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${APP_NAME} — train what's ready`,
  description:
    "Recovery-aware split planning: an interactive body map that color-codes every muscle's recovery, auto-plans your week, and syncs across devices.",
};

/**
 * Runs before first paint to set the dark class from localStorage, so a
 * dark-mode user never sees a white flash while React hydrates. It has to be
 * inline and blocking — that is the whole point.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('fettle.theme')||localStorage.getItem('pulse.theme');var d=t==='dark'||((!t||t==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${outfit.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
