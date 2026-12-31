import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Each screen checks who is signed in for itself, so nothing depends on this layout. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
