import { can } from "@/lib/access";
import { currentUser } from "@/server/auth";
import { db, log, ready } from "@/server/db";

const LIMIT = 4_000_000;

/** Checks the file itself rather than trusting its name. */
function imageType(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "image/png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function GET() {
  const user = await currentUser();
  if (!can(user, "content")) return Response.json({ error: "Not allowed" }, { status: 403 });
  const rows = await db()`select id, name from club.media order by created_at desc limit 200`;
  return Response.json({ photos: rows.map((row) => ({ src: `/media/${row.id}`, name: row.name })) }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const bytes = Buffer.from(await request.arrayBuffer());
  const user = await currentUser();
  if (!user || !can(user, "content", "edit")) return Response.json({ error: "You don’t have permission to add photos." }, { status: 403 });
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "Not allowed" }, { status: 403 });
  if (bytes.length > LIMIT) return Response.json({ error: "That photo is too large." }, { status: 413 });
  const type = imageType(bytes);
  if (!type) return Response.json({ error: "Use a JPEG, PNG, or WebP photo." }, { status: 400 });
  const name = decodeURIComponent(request.headers.get("x-file-name") ?? "").slice(0, 120);
  await ready();
  const [row] = await db()`insert into club.media (type, bytes, name) values (${type}, ${bytes}, ${name}) returning id`;
  await log(user.name, `Added the photo ${name || "without a name"}`);
  return Response.json({ src: `/media/${row.id}` });
}
