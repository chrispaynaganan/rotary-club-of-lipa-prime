import type { Metadata, Viewport } from "next";
import { ContactStrip } from "@/components/contact-strip";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { club } from "@/data/club";
import "./globals.css";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: club.name, template: `%s | ${club.name}` },
  description: club.description,
  robots: club.isPreview ? { index: false, follow: false } : undefined,
  openGraph: { title: club.name, description: club.description, images: ["/photos/clean-up.jpg"], type: "website" },
};

export const viewport: Viewport = { themeColor: "#f0f0f0", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH">
      <body>
        <a href="#main" className="sr-only z-50 bg-white p-4 font-sans focus:not-sr-only focus:fixed">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <ContactStrip />
        <Footer />
      </body>
    </html>
  );
}
