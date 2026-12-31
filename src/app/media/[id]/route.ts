import { db, hasDatabase } from "@/server/db";

/** Photos uploaded in /admin. Each upload gets a new address, so it can be cached for good. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase || !/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [row] = await db()`select type, bytes from club.media where id = ${id}`;
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(row.bytes), { headers: { "Content-Type": row.type, "Cache-Control": "public, max-age=31536000, immutable" } });
}
