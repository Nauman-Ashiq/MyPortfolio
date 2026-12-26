import type { Metadata, Viewport } from "next";
import { Anybody, Schibsted_Grotesk } from "next/font/google";
import { SmoothScroll } from "@/components/smooth-scroll";
import "./globals.css";

const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anybody" });
const body = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });

const title = "Muhammad Nauman, developer and security tester";
const description = "Software engineering student who builds software, then tries to break it. See his exam system, web vulnerability scanner and 3D websites.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#06264a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
