import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { AppProvider } from "@/providers/app-provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AERIS | Digital Twin Simulator",
    template: "%s | AERIS",
  },

  description:
    "An interactive room digital twin for thermal simulation, environmental forecasting and energy-aware comfort management.",

  applicationName: "AERIS",

  keywords: [
    "AERIS",
    "Digital Twin",
    "Room Simulation",
    "Machine Learning",
    "Energy Optimization",
    "Thermal Simulation",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en" className={`dark ${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
