import Link from "next/link";
import { AdminShell } from "@/components/admin/shell";
import { docs } from "@/content/defaults";
import { can } from "@/lib/access";
import { requireArea } from "@/server/auth";
import { db } from "@/server/db";

const day = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium" });

export default async function ContentList() {
  const user = await requireArea("content");
  const saved = new Map((await db()`select key, saved_at, saved_by from club.content`).map((row) => [row.key, row]));
  return (
    <AdminShell user={user} title="Website content" intro={can(user, "content", "edit") ? "Choose what to edit. Changes go live as soon as you save, and you can go back to an earlier version." : "You can read everything here. Ask an owner if you need to edit."}>
      <ul className="border-b border-hairline">
        {docs.map((doc) => {
          const row = saved.get(doc.key);
          return (
            <li key={doc.key} className="border-t border-hairline">
              <Link href={`/admin/content/${doc.key}`} className="group grid gap-x-8 gap-y-1 py-4 md:grid-cols-[15rem_1fr_auto] md:items-baseline">
                <span className="font-sans text-lg font-medium tracking-tight underline-offset-4 group-hover:underline">{doc.name}</span>
                <span className="text-slate">{doc.about}</span>
                <span className="text-sm text-slate">{row ? `${day.format(row.saved_at)}, ${row.saved_by}` : "Not edited yet"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </AdminShell>
  );
}
