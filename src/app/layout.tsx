import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Caveat } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/motion-provider";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

export const metadata: Metadata = {
  title: "Between Us",
  description: "A little space for everything that makes us, us.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbf6ee",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${fraunces.variable} ${caveat.variable}`}
    >
     <body className="min-h-dvh">
     <MotionProvider>{children}</MotionProvider>
     </body>
    </html>
  );
}