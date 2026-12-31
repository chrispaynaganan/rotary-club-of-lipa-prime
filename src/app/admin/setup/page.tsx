import { redirect } from "next/navigation";
import { ActionForm, control, Labeled } from "@/components/action-form";
import { SectionTitle } from "@/components/ui";
import { createOwner } from "@/server/actions";
import { userCount } from "@/server/auth";
import { hasDatabase, ready } from "@/server/db";

export default async function Setup() {
  const hasCode = (process.env.SETUP_CODE ?? "").length >= 12;
  if (hasDatabase) {
    await ready();
    if (await userCount()) redirect("/admin");
  }
  const steps = [
    { title: "Connect a database", done: hasDatabase, text: "In Vercel, open this project, then Storage. Create a Neon or Supabase Postgres database and connect it to the project." },
    { title: "Choose a setup code", done: hasCode, text: "In Vercel, open Settings, then Environment Variables. Add SETUP_CODE with a private code of at least 12 characters. It proves you control this site." },
    { title: "Redeploy", done: hasDatabase && hasCode, text: "In Deployments, open the latest one’s menu and choose Redeploy, so the site can see both." },
  ];
  return (
    <main id="main" className="mx-auto max-w-160 px-5 py-16">
      <SectionTitle>Set up the admin area</SectionTitle>
      <p className="mt-4 leading-normal text-slate">You only do this once. You will be the site’s owner, with full access to everything.</p>
      <ol className="mt-10 border-b border-hairline">
        {steps.map((step) => (
          <li key={step.title} className="border-t border-hairline py-5">
            <div className="flex items-baseline justify-between gap-6">
              <h2 className="font-sans text-xl font-medium tracking-tight">{step.title}</h2>
              <span className={`shrink-0 font-sans text-sm ${step.done ? "text-green-900" : "text-slate"}`}>{step.done ? "Done" : "Not done yet"}</span>
            </div>
            {!step.done && <p className="mt-2 leading-normal">{step.text}</p>}
          </li>
        ))}
      </ol>
      {hasDatabase && hasCode && (
        <div className="mt-10">
          <ActionForm action={createOwner} button="Create my owner account">
            <Labeled label="Setup code" hint="The SETUP_CODE you added in Vercel.">
              <input name="code" type="password" required autoComplete="off" className={control} />
            </Labeled>
            <Labeled label="Your name">
              <input name="name" required autoComplete="name" className={control} />
            </Labeled>
            <Labeled label="Email address">
              <input name="email" type="email" required autoComplete="username" className={control} />
            </Labeled>
            <Labeled label="Password" hint="At least 10 characters. A few unrelated words work well.">
              <input name="password" type="password" required minLength={10} autoComplete="new-password" className={control} />
            </Labeled>
          </ActionForm>
        </div>
      )}
    </main>
  );
}
