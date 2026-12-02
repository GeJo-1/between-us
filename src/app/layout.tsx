import type { Metadata, Viewport } from "next";
import {
  Caveat,
  Cormorant_Garamond,
  Figtree,
  Fraunces,
  Josefin_Sans,
  Playfair_Display,
  Young_Serif,
} from "next/font/google";
import "./globals.css";
import "./themes.css";
import { MotionProvider } from "@/components/motion-provider";
import { getTheme } from "@/lib/theme-server";
import { themeInfo } from "@/lib/themes";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });
const youngSerif = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-young-serif",
});
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  preload: false,
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  preload: false,
});
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  preload: false,
});
const josefin = Josefin_Sans({
  subsets: ["latin"],
  variable: "--font-josefin",
  preload: false,
});

export const metadata: Metadata = {
  title: "Between Us",
  description: "A little space just for us.",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Between Us",
    statusBarStyle: "black-translucent",
  },
};

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();

  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    interactiveWidget: "resizes-content",
    themeColor: themeInfo(theme).bar,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = await getTheme();

  const fontClasses = [
    figtree.variable,
    caveat.variable,
    youngSerif.variable,
    cormorant.variable,
    playfair.variable,
    fraunces.variable,
    josefin.variable,
  ].join(" ");

  return (
    <html lang="en" data-theme={theme} className={fontClasses}>
      <body className="min-h-dvh">
        <div aria-hidden="true" className="ambient" />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}