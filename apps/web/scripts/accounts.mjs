// node --env-file=.env scripts/accounts.mjs [--apply]
import { getMigrations } from "better-auth/db/migration";
import pg from "pg";

const url = new URL(process.env.DATABASE_URL);
url.searchParams.set("sslmode", "verify-full");
const pool = new pg.Pool({ connectionString: url.href, enableChannelBinding: true });
try {
  const migrations = await getMigrations({ database: pool }, { throwOnUnsafe: true });
  const sql = `${await migrations.compileMigrations()}
    CREATE TABLE IF NOT EXISTS journey_save (
      player text PRIMARY KEY REFERENCES "user" (id) ON DELETE CASCADE,
      revision integer NOT NULL DEFAULT 1,
      data jsonb NOT NULL,
      updated timestamptz NOT NULL DEFAULT now()
    );`;
  if (process.argv.includes("--apply")) await pool.query(`BEGIN; ${sql} COMMIT;`);
  else console.log(sql);
} finally {
  await pool.end();
}
