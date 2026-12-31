import type { Metadata, Viewport } from "next";
import { getContent } from "@/server/content";
import "./globals.css";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export async function generateMetadata(): Promise<Metadata> {
  const { settings, home } = await getContent();
  return {
    metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
    title: { default: settings.name, template: `%s | ${settings.name}` },
    description: settings.description,
    robots: settings.allowSearchEngines ? undefined : { index: false, follow: false },
    openGraph: { title: settings.name, description: settings.description, images: [home.slides[0]?.photo.src || "/photos/clean-up.jpg"], type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#f0f0f0", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH">
      <body>
        <a href="#main" className="sr-only z-50 bg-white p-4 font-sans focus:not-sr-only focus:fixed">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
