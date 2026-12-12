import type { Metadata } from "next";
import localFont from "next/font/local";
const inter = localFont({
  src: "./fonts/inter.woff2",
  variable: "--font-inter-local",
  weight: "100 900",
  display: "swap",
});
const manrope = localFont({
  src: "./fonts/manrope.woff2",
  variable: "--font-manrope-local",
  weight: "200 800",
  display: "swap",
});
import "./globals.css";
import { getSettings } from "@/server/services/content";
import { Suspense } from "react";
import { PageActionLoader } from "@/components/page-action-loader";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const { data } = await getSettings();
  return {
    title: {
      default: `${data.labName} — ${data.tagline}`,
      template: `%s | ${data.labName}`,
    },
    description: data.description,
    referrer: "strict-origin-when-cross-origin",
  };
}
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Suspense fallback={null}>
          <PageActionLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
