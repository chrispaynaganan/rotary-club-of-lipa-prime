import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageView } from "@/components/sections";
import { SiteShell } from "@/components/site-shell";
import { requireArea } from "@/server/auth";
import { getSite, workingPage } from "@/server/pages";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The newest draft of a page, as visitors would see it. Only for people who manage the website. */
export default async function Preview({ params }: { params: Promise<{ path?: string[] }> }) {
  await requireArea("content");
  const path = `/${((await params).path ?? []).map(decodeURIComponent).join("/")}`;
  const found = await workingPage(path);
  if (!found) notFound();
  return (
    <SiteShell count={false}>
      <PageView page={found.page} site={await getSite()} path={path} />
      <div className="squircle fixed bottom-4 left-4 z-50 flex items-center gap-4 rounded-xl bg-navy px-4 py-2.5 font-sans text-sm text-white shadow-lg shadow-navy/30">
        {found.hasDraft || !found.isLive ? "Preview of your draft" : "This is the live version"}
        <Link href={`/admin/editor?page=${encodeURIComponent(path)}`} className="underline underline-offset-4">
          Edit
        </Link>
      </div>
    </SiteShell>
  );
}
