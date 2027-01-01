import Link from "next/link";
import { VisitorBars } from "@/components/admin/bars";
import { AdminShell, Panel } from "@/components/admin/shell";
import { requireArea } from "@/server/auth";
import { getInsights, MIN_ANSWERS, ranges, type Count } from "@/server/insights";

const spent = (seconds: number) => (seconds >= 60 ? `${Math.floor(seconds / 60)} min ${seconds % 60} sec` : `${seconds} sec`);

function change(now: number, before: number) {
  if (!before) return "No earlier visits to compare";
  const percent = Math.round(((now - before) / before) * 100);
  return percent === 0 ? "Same as the period before" : `${Math.abs(percent)}% ${percent > 0 ? "more" : "less"} than the period before`;
}

/** Counts with a bar behind each name, longest first. */
function Ranking({ title, items, unit, empty = "Nothing to show yet.", detail }: { title: string; items: Count[]; unit: string; empty?: string; detail?: (item: Count, i: number) => string }) {
  const most = Math.max(...items.map((item) => item.n), 1);
  return (
    <section className="squircle min-w-0 rounded-2xl bg-white p-5 shadow-sm shadow-navy/5">
      <div className="flex items-baseline justify-between gap-4 pb-3">
        <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        {items.length > 0 && <span className="text-sm text-slate">{unit}</span>}
      </div>
      <ul className="border-b border-hairline">
        {items.length === 0 && <li className="border-t border-hairline py-3 text-sm leading-normal text-slate">{empty}</li>}
        {items.map((item, i) => (
          <li key={item.name} className="relative flex min-h-10 items-center justify-between gap-4 border-t border-hairline px-2 py-2 text-sm">
            <span aria-hidden className="absolute inset-y-1 left-0 rounded-r-sm bg-royal/12" style={{ width: `${(item.n / most) * 100}%` }} />
            <span className="relative min-w-0 break-words">
              {item.name}
              {detail && <span className="text-slate">{detail(item, i)}</span>}
            </span>
            <span className="relative font-sans tabular-nums">{item.n}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Insights({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  const { days } = await searchParams;
  const range = ranges.find((item) => item.key === days) ?? ranges[1];
  const user = await requireArea("insights");
  const data = await getInsights(Number(range.key));
  const { now, then, members } = data;

  const totals = [
    { name: "Visitors", value: now.visitors.toLocaleString("en"), note: change(now.visitors, then.visitors) },
    { name: "Page views", value: now.views.toLocaleString("en"), note: change(now.views, then.views) },
    { name: "Average time on a page", value: spent(now.seconds), note: then.seconds ? `${spent(then.seconds)} in the period before` : "No earlier visits to compare" },
    { name: "Signed-in members", value: now.members.toLocaleString("en"), note: `${members.people} ${members.people === 1 ? "account" : "accounts"} in total` },
  ];

  return (
    <AdminShell user={user} title="Insights" intro="Who visits the website and what they read. People who manage the site aren’t counted.">
      <nav aria-label="Time period" className="mb-8 flex flex-wrap gap-2.5">
        {ranges.map((item) => (
          <Link
            key={item.key}
            href={`/admin/insights?days=${item.key}`}
            aria-current={item === range ? "true" : undefined}
            className="squircle flex min-h-11 items-center rounded-xl border border-transparent bg-white px-4 font-sans text-sm hover:border-black aria-[current]:border-black aria-[current]:bg-black aria-[current]:text-white"
          >
            {item.name}
          </Link>
        ))}
      </nav>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {totals.map((item) => (
          <div key={item.name} className="squircle rounded-2xl bg-white p-5 shadow-sm shadow-navy/5">
            <dt className="text-sm text-slate">{item.name}</dt>
            <dd className="mt-1 font-sans text-3xl font-semibold tracking-tight">{item.value}</dd>
            <dd className="mt-1 text-sm text-slate">{item.note}</dd>
          </div>
        ))}
      </dl>

      <Panel className="mt-4" title={`Visitors per ${data.unit}`}>
        <VisitorBars key={range.key} bars={data.bars} />
      </Panel>

      <h2 className="mt-10 mb-4 text-xl font-semibold tracking-tight">What they read and how they found you</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Ranking title="Pages" unit="Page views" items={data.pages} detail={(_, i) => (data.pages[i].seconds ? `, ${spent(data.pages[i].seconds)} on average` : "")} />
        <Ranking title="Where they came from" unit="Visitors" items={data.sources} />
      </div>

      <h2 className="mt-10 mb-4 text-xl font-semibold tracking-tight">Who visits</h2>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Ranking title="Country" unit="Visitors" items={data.countries} />
        <Ranking title="City" unit="Visitors" items={data.cities} />
        <Ranking title="Language" unit="Visitors" items={data.languages} />
        <Ranking title="Device" unit="Visitors" items={data.devices} />
        <Ranking title="Browser" unit="Visitors" items={data.browsers} />
        <Ranking title="Operating system" unit="Visitors" items={data.systems} />
      </div>

      <h2 className="mt-10 mb-1 text-xl font-semibold tracking-tight">Who your members are</h2>
      <p className="mb-4 max-w-prose text-sm text-slate">From details members choose to share in the member area. A list appears once {MIN_ANSWERS} or more members have answered.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {members.groups.map((group) => (
          <Ranking key={group.title} title={group.title} unit="Members" items={group.list} empty={`${group.answered} of ${MIN_ANSWERS} answers so far.`} />
        ))}
      </div>

      <div className="mt-10 text-sm leading-normal text-slate">
        <h2 className="font-sans font-medium text-black">How to read these numbers</h2>
        <p className="mt-2 max-w-prose">
          A visitor is counted once per day, so someone who comes back on another day counts again. Cities are estimates from the internet connection and can be off. The site doesn’t collect the age or gender of
          anonymous visitors, because it has no honest way to know them. Visit records are deleted after 13 months.
        </p>
      </div>
    </AdminShell>
  );
}
