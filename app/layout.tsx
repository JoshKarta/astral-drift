import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Lexend,
  Pixelify_Sans,
  Shantell_Sans,
} from "next/font/google";
import "./globals.css";
import { ConvexClientProvider } from "@/providers/ConvexClientProvider";
import { Toaster } from "react-hot-toast";
import { DEFAULT_THEME, themeScript } from "@/lib/theme";

// Site colours
const lexend = Lexend({ variable: "--font-lexend", subsets: ["latin"] });
const shantell = Shantell_Sans({
  variable: "--font-shantell",
  subsets: ["latin"],
});

// Pixel lake, only downloaded when that theme is used
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  preload: false,
});
const pixelify = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Astral Drift",
  description: "Just your usual 'jongens meisjes' game.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      // The script below may set the saved theme before React loads
      suppressHydrationWarning
      className={`${lexend.variable} ${shantell.variable} ${jetbrains.variable} ${pixelify.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <ConvexClientProvider>
          <Toaster position="top-center" reverseOrder />
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
