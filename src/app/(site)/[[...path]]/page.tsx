import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageView } from "@/components/sections";
import { livePage, livePages } from "@/server/content";
import { getSite } from "@/server/pages";

type Props = { params: Promise<{ path?: string[] }> };

const pathOf = async (params: Props["params"]) => `/${((await params).path ?? []).map(decodeURIComponent).join("/")}`;

export async function generateStaticParams() {
  return (await livePages()).map(({ path }) => ({ path: path.split("/").filter(Boolean) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await livePage(await pathOf(params));
  if (!found) return {};
  const { title, description } = found.page;
  return { title: title || undefined, description: description || undefined };
}

/** Every public page. What each one contains is set in the editor. */
export default async function SitePage({ params }: Props) {
  const path = await pathOf(params);
  const found = await livePage(path);
  if (!found) notFound();
  return <PageView page={found.page} site={await getSite()} path={path} />;
}
