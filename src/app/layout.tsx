import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthSessionProvider } from "@/components/auth-session-provider";
import { FirebaseAnalyticsProvider } from "@/components/firebase-analytics-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export const metadata: Metadata = {
  title: "FITTED® — Streetwear Built For Culture",
  description:
    "Premium streetwear designed for every move. Modern silhouettes, premium fabrics and culture-driven detail — built in limited runs for those who lead.",
  keywords: [
    "FITTED",
    "streetwear",
    "hoodies",
    "tees",
    "cargo pants",
    "limited runs",
    "FW26",
  ],
  authors: [{ name: "FITTED®" }],
  openGraph: {
    title: "FITTED® — Streetwear Built For Culture",
    description:
      "Premium streetwear designed for every move. Built in limited runs for those who lead.",
    siteName: "FITTED®",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AuthSessionProvider>
            <FirebaseAnalyticsProvider>
              {children}
              <Toaster />
              <SonnerToaster position="bottom-right" />
            </FirebaseAnalyticsProvider>
          </AuthSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
