import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata = {
  title: {
    default: "Bechedaw — Good things deserve a second owner",
    template: "%s · Bechedaw",
  },
  description:
    "Bechedaw.com is a community marketplace for pre-owned goods. Buy and sell verified listings with secure payments and reviewed sellers.",
  applicationName: "Bechedaw.com",
  keywords: ["marketplace", "pre-owned", "second hand", "buy and sell", "Bechedaw"],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F3EF" },
    { media: "(prefers-color-scheme: dark)", color: "#171B18" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${manrope.variable} ${fraunces.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
