import { PageHead } from "@/components/admin/head";
import { AdminShell, Panel, settingsTabs } from "@/components/admin/shell";
import { fullDate } from "@/lib/dates";
import { requireOwner } from "@/server/auth";
import { db } from "@/server/db";

const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });
const timeOf = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });

type Entry = { who: string; what: string; at: Date; times: number };

/** Who changed what, by day. The same change made several times in a row counts as one line. */
export default async function History() {
  const user = await requireOwner();
  const rows = await db()<{ at: Date; who: string; what: string }[]>`select at, who, what from club.activity order by id desc limit 200`;
  const days: { day: string; list: Entry[] }[] = [];
  for (const row of rows) {
    const day = dayOf.format(row.at);
    if (days.at(-1)?.day !== day) days.push({ day, list: [] });
    const { list } = days.at(-1)!;
    const last = list.at(-1);
    if (last && last.who === row.who && last.what === row.what) last.times++;
    else list.push({ ...row, times: 1 });
  }
  return (
    <AdminShell user={user} place="history">
      <PageHead title="Settings" tabs={settingsTabs(user, "/admin/history")}>
        <p className="text-sm text-slate">The last {rows.length} changes. Only owners see this.</p>
      </PageHead>
      <Panel>
        <div className="grid gap-6">
          {days.map(({ day, list }) => (
            <section key={day} className="grid gap-x-8 gap-y-2 md:grid-cols-[14rem_minmax(0,1fr)]">
              <h2 className="text-sm font-semibold">{fullDate(day)}</h2>
              <ul>
                {list.map((item, i) => (
                  <li key={i} className="flex min-h-10 items-baseline justify-between gap-4 border-t border-hairline py-2 text-sm first:border-t-0 md:first:pt-0">
                    <span>
                      {item.what}
                      {item.times > 1 && <span className="text-slate">, {item.times} times</span>}
                    </span>
                    <span className="shrink-0 text-right text-slate">
                      {item.who}, {timeOf.format(item.at)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Panel>
    </AdminShell>
  );
}
