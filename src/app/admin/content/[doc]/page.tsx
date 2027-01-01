import Link from "next/link";
import { notFound } from "next/navigation";
import { DocEditor } from "@/components/admin/doc-editor";
import { AdminShell, Panel } from "@/components/admin/shell";
import { ButtonLink } from "@/components/ui";
import { defaults, docs, type DocKey } from "@/content/defaults";
import { fitDoc, type Json } from "@/content/fit";
import { can } from "@/lib/access";
import { requireArea } from "@/server/auth";
import { db } from "@/server/db";

/** Set once and rarely touched, so they share one place in the sidebar. */
const settings = ["settings", "menus", "contact", "events"];

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });

export default async function EditDoc({ params }: { params: Promise<{ doc: string }> }) {
  const { doc: key } = await params;
  const user = await requireArea("content");
  const doc = docs.find((item) => item.key === key);
  if (!doc) notFound();
  const [[row], revisions] = await Promise.all([
    db()`select value, version from club.content where key = ${key}`,
    db()`select id, value, saved_at, saved_by from club.revisions where key = ${key} order by id desc limit 20`,
  ]);
  const start = defaults[doc.key] as unknown as Json;
  return (
    <AdminShell
      user={user}
      title={settings.includes(key) ? "Settings" : doc.name}
      intro={settings.includes(key) ? "Things you set once and rarely change." : doc.about}
      actions={
        <ButtonLink variant="line" href={doc.path}>
          View on the website
        </ButtonLink>
      }
    >
      {settings.includes(key) && (
        <nav aria-label="Settings" className="mb-4 flex gap-1 overflow-x-auto">
          {settings.map((item) => (
            <Link
              key={item}
              href={`/admin/content/${item}`}
              aria-current={item === key ? "page" : undefined}
              className="squircle grid min-h-10 shrink-0 place-items-center rounded-xl px-4 text-sm text-black/70 hover:bg-black/5 aria-[current]:bg-white aria-[current]:font-medium aria-[current]:text-black aria-[current]:shadow-sm"
            >
              {docs.find((entry) => entry.key === item)!.name}
            </Link>
          ))}
        </nav>
      )}
      <Panel>
        <DocEditor
          key={doc.key}
          doc={doc.key}
          only={doc.only}
          value={(row ? fitDoc(doc.key as DocKey, row.value) : start) as unknown as Json}
          version={row?.version ?? 0}
          canEdit={can(user, "content", "edit")}
          history={[
            ...revisions.map((item) => ({ id: String(item.id), label: `${when.format(item.saved_at)}, ${item.saved_by}`, value: fitDoc(doc.key as DocKey, item.value) as unknown as Json })),
            { id: "start", label: "The original version", value: start },
          ]}
        />
      </Panel>
    </AdminShell>
  );
}
