import Link from "next/link";
import { VisitorBars } from "@/components/admin/bars";
import { By } from "@/components/admin/by";
import { PageHead } from "@/components/admin/head";
import { AdminShell, Panel } from "@/components/admin/shell";
import { requireArea } from "@/server/auth";
import { pageEntries } from "@/server/pages";
import { getInsights, MIN_ANSWERS, ranges, type Count } from "@/server/insights";

const spent = (seconds: number) => (seconds >= 60 ? `${Math.floor(seconds / 60)} min ${seconds % 60} sec` : `${seconds} sec`);

function change(now: number, before: number) {
  if (!before) return "No earlier visits to compare";
  const percent = Math.round(((now - before) / before) * 100);
  return percent === 0 ? "Same as the period before" : `${Math.abs(percent)}% ${percent > 0 ? "more" : "less"} than the period before`;
}

/** Counts with a bar behind each name, longest first. */
function Ranking({ items, empty = "Nothing to show yet.", detail }: { items: Count[]; empty?: string; detail?: (item: Count, i: number) => string }) {
  const most = Math.max(...items.map((item) => item.n), 1);
  if (items.length === 0) return <p className="py-2 text-sm leading-normal text-slate">{empty}</p>;
  return (
    <ul>
      {items.map((item, i) => (
        <li key={`${item.name}${i}`} className="relative flex min-h-10 items-center justify-between gap-4 border-t border-hairline px-2 py-2 text-sm first:border-t-0">
          <span aria-hidden className="absolute inset-y-1 left-0 rounded-r-sm bg-royal/12 dark:bg-azure/20" style={{ width: `${(item.n / most) * 100}%` }} />
          <span className="relative min-w-0 break-words">
            {item.name}
            {detail && <span className="text-slate">{detail(item, i)}</span>}
          </span>
          <span className="relative font-sans tabular-nums">{item.n}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function Insights({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  const { days } = await searchParams;
  const range = ranges.find((item) => item.key === days) ?? ranges[1];
  const user = await requireArea("insights");
  const [data, entries] = await Promise.all([getInsights(Number(range.key)), pageEntries()]);
  const pages = data.pages.map((item) => ({ ...item, name: entries.find((entry) => entry.path === item.name)?.name ?? item.name }));
  const { now, then, members } = data;

  const totals = [
    { name: "Visitors", value: now.visitors.toLocaleString("en"), note: change(now.visitors, then.visitors) },
    { name: "Page views", value: now.views.toLocaleString("en"), note: change(now.views, then.views) },
    { name: "Average time on a page", value: spent(now.seconds), note: then.seconds ? `${spent(then.seconds)} in the period before` : "No earlier visits to compare" },
    { name: "Signed-in members", value: now.members.toLocaleString("en"), note: `${members.people} ${members.people === 1 ? "account" : "accounts"} in total` },
  ];

  return (
    <AdminShell user={user} place="insights">
      <PageHead
        title="Visitors"
        action={
          <nav aria-label="Time period" className="squircle flex gap-0.5 rounded-xl bg-black/6 p-1">
            {ranges.map((item) => (
              <Link
                key={item.key}
                href={`/admin/insights?days=${item.key}`}
                scroll={false}
                aria-current={item === range ? "true" : undefined}
                className="squircle flex min-h-9 items-center rounded-lg px-3 text-sm text-black/70 transition-colors hover:text-black aria-[current]:bg-lift aria-[current]:font-medium aria-[current]:text-black aria-[current]:shadow-sm"
              >
                {item.name}
              </Link>
            ))}
          </nav>
        }
      >
        <p className="text-sm text-slate">
          <span className="font-medium text-black">{now.visitors === 1 ? "1 person" : `${now.visitors.toLocaleString("en")} people`}</span> visited in the last {range.name}. People who manage the site aren’t counted.
        </p>
      </PageHead>
      <dl className="squircle grid grid-cols-2 overflow-clip rounded-2xl bg-white shadow-sm shadow-navy/5 xl:grid-cols-4">
        {totals.map((item, i) => (
          <div key={item.name} className={`border-hairline px-5 py-4 ${i % 2 ? "border-l" : ""} ${i > 1 ? "max-xl:border-t" : ""} ${i === 2 ? "xl:border-l" : ""}`}>
            <dt className="text-sm text-slate">{item.name}</dt>
            <dd className="mt-0.5 font-sans text-2xl font-semibold tracking-tight">{item.value}</dd>
            <dd className="mt-0.5 text-sm text-slate">{item.note}</dd>
          </div>
        ))}
      </dl>

      <Panel className="mt-4" title={`Visitors per ${data.unit}`}>
        <VisitorBars key={range.key} bars={data.bars} />
      </Panel>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <By
          title="Top"
          label="What to list"
          lists={[
            { name: "Pages, by views", body: <Ranking items={pages} detail={(_, i) => (data.pages[i].seconds ? `, ${spent(data.pages[i].seconds)} on average` : "")} /> },
            { name: "Sites that sent visitors", body: <Ranking items={data.sources} /> },
          ]}
        />
        <By
          title="Visitors by"
          label="Visitors by"
          lists={[
            { name: "City", body: <Ranking items={data.cities} /> },
            { name: "Country", body: <Ranking items={data.countries} /> },
            { name: "Language", body: <Ranking items={data.languages} /> },
            { name: "Device", body: <Ranking items={data.devices} /> },
            { name: "Browser", body: <Ranking items={data.browsers} /> },
            { name: "Operating system", body: <Ranking items={data.systems} /> },
          ]}
        />
        <By
          title="Members by"
          label="Members by"
          lists={members.groups.map((group) => ({
            name: group.title,
            body: <Ranking items={group.list} empty={`${group.answered} of ${MIN_ANSWERS} answers so far. Members choose whether to share this.`} />,
          }))}
        />
      </div>

      <details className="mt-5 text-sm leading-normal text-slate">
        <summary className="min-h-9 cursor-pointer text-black underline-offset-4 hover:underline">How to read these numbers</summary>
        <p className="mt-1 max-w-prose">
          A visitor is counted once per day, so someone who comes back on another day counts again. Cities are estimates from the internet connection and can be off. The site doesn’t collect the age or gender of
          anonymous visitors, because it has no honest way to know them. Visit records are deleted after 13 months.
        </p>
      </details>
    </AdminShell>
  );
}
