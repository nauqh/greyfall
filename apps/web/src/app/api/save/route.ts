import { z } from "zod";
import { getAccounts } from "../../../server/auth";
import { keys } from "../../../shared/journey";

const save = z.object({
  player: z.string(),
  revision: z.number().int().nonnegative(),
  data: z.record(z.string().refine((key) => keys.includes(key)), z.string()),
});

async function handle(request: Request) {
  const { auth, database } = getAccounts();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response(null, { status: 401 });
  const { id, email } = session.user;
  if (request.method === "GET") {
    const { rows } = await database.query("SELECT revision, updated, data FROM journey_save WHERE player = $1", [id]);
    return Response.json({ player: id, email, ...(rows[0] ?? { revision: 0, updated: null, data: {} }) },
      { headers: { "Cache-Control": "private, no-store" } });
  }

  const origin = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin;
  if (request.headers.get("origin") !== origin || !request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 403 });
  }
  const body = await request.text();
  if (body.length > 512_000) return new Response(null, { status: 413 });
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return new Response(null, { status: 400 });
  }
  const input = save.safeParse(parsed);
  if (!input.success || input.data.data.prologue !== "1") return new Response(null, { status: 400 });
  const { player, data, revision } = input.data;
  if (player !== id) return new Response(null, { status: 403 });
  const result = revision === 0
    ? await database.query("INSERT INTO journey_save (player, data) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING revision", [id, data])
    : await database.query("UPDATE journey_save SET data = $2, revision = revision + 1, updated = now() WHERE player = $1 AND revision = $3 RETURNING revision", [id, data, revision]);
  if (!result.rowCount) return new Response(null, { status: 409 });
  return Response.json(result.rows[0]);
}

export { handle as GET, handle as PUT };
