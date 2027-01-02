import Link from "next/link";
import { notFound } from "next/navigation";
import { DocEditor } from "@/components/admin/doc-editor";
import { AdminShell } from "@/components/admin/shell";
import { ButtonLink } from "@/components/ui";
import { defaults, docs } from "@/content/defaults";
import { fitDoc } from "@/content/fit";
import { pageLinks } from "@/content/links";
import { can } from "@/lib/access";
import { today } from "@/lib/dates";
import { requireArea } from "@/server/auth";
import { getDocs } from "@/server/content";
import { db } from "@/server/db";
import { pageEntries } from "@/server/pages";

/** Set once and rarely touched, so they share one place in the sidebar. */
const settings = ["settings", "menus", "contact", "events"];

const when = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });

export default async function EditDoc({ params }: { params: Promise<{ doc: string }> }) {
  const { doc: key } = await params;
  const user = await requireArea("content");
  const doc = docs.find((item) => item.key === key);
  if (!doc) notFound();
  const [
    [row],
    revisions,
    pages,
    {
      settings: { email },
    },
  ] = await Promise.all([
    db()`select value, version from club.content where key = ${key}`,
    db()`select id, value, saved_at, saved_by from club.revisions where key = ${key} order by id desc limit 20`,
    pageEntries(),
    getDocs(),
  ]);
  const start = defaults[doc.key];
  return (
    <AdminShell
      user={user}
      title={settings.includes(key) ? "Settings" : doc.name}
      intro={settings.includes(key) ? "Things you set once and rarely change." : doc.about}
      actions={
        <ButtonLink variant="line" href={doc.path}>
          View it
          <span className="sr-only"> on the website</span>
        </ButtonLink>
      }
    >
      <DocEditor
        key={doc.key}
        doc={doc.key}
        value={row ? fitDoc(doc.key, row.value) : start}
        version={row?.version ?? 0}
        canEdit={can(user, "content", "edit")}
        today={today()}
        links={pageLinks(pages, email)}
        history={[
          ...revisions.map((item) => ({ id: String(item.id), label: `${when.format(item.saved_at)}, ${item.saved_by}`, value: fitDoc(doc.key, item.value) })),
          { id: "start", label: "the original version", value: start },
        ]}
        tabs={
          settings.includes(key) && (
            <nav aria-label="Settings" className="-mx-1 flex max-w-full gap-1 overflow-x-auto p-1">
              {settings.map((item) => (
                <Link
                  key={item}
                  href={`/admin/content/${item}`}
                  aria-current={item === key ? "page" : undefined}
                  className="squircle grid min-h-10 shrink-0 place-items-center rounded-xl px-3 text-sm text-black/70 md:px-4 transition-colors hover:bg-black/5 aria-[current]:bg-white aria-[current]:font-medium aria-[current]:text-black aria-[current]:shadow-sm"
                >
                  {docs.find((entry) => entry.key === item)!.name}
                </Link>
              ))}
            </nav>
          )
        }
      />
    </AdminShell>
  );
}
