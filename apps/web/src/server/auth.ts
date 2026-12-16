import { betterAuth } from "better-auth";
import { Pool } from "pg";

function accounts() {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("sslmode", "verify-full");
  const database = new Pool({ connectionString: url.href, enableChannelBinding: true, max: 5 });
  const auth = betterAuth({
    database,
    baseURL: process.env.BETTER_AUTH_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:3000" : undefined),
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    rateLimit: { enabled: true },
  });
  return { auth, database };
}

let instance: ReturnType<typeof accounts>;
export function getAccounts() {
  return (instance ??= accounts());
}
