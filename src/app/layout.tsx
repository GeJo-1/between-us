import type { Metadata, Viewport } from "next";
import { Caveat, Figtree, Young_Serif } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/motion-provider";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const youngSerif = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-young-serif",
});
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

export const metadata: Metadata = {
  title: "Between Us",
  description: "A little space for everything that makes us, us.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2a0f24",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${youngSerif.variable} ${caveat.variable}`}
    >
      <body className="min-h-dvh">
        <div aria-hidden="true" className="ambient">
          <div className="dust" />
          <div className="dust dust-twinkle" />
        </div>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}