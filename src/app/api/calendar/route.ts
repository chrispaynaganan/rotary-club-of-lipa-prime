import { can } from "@/lib/access";
import { isMonth } from "@/lib/dates";
import { currentUser } from "@/server/auth";
import { monthEvents } from "@/server/events";

/** One month of events. Members-only minutes are added only for someone who is signed in. */
export async function GET(request: Request) {
  const month = new URL(request.url).searchParams.get("month") ?? "";
  if (!isMonth(month) || month < "2000-01" || month > "2099-12") return Response.json({ error: "Unknown month" }, { status: 400 });
  const user = await currentUser();
  const events = await monthEvents(month, { member: user !== null, drafts: can(user, "calendar") });
  return Response.json({ events }, { headers: { "Cache-Control": "private, no-store" } });
}
