import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WeatherNext Studio — DeepMind AI Weather Forecasting",
  description:
    "Explore 64-member DeepMind WeatherNext 2 ensemble forecasts, AI-vs-physics NWP comparisons, and GraphCast inference pipelines.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
