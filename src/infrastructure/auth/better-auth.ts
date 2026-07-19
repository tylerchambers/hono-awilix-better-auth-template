import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { AppConfig } from "../config.ts";
import type { Database } from "../database/database.ts";
import { schema } from "../database/schema.ts";

export function createAuth({
  config,
  database,
}: {
  readonly config: AppConfig;
  readonly database: Database;
}) {
  return betterAuth({
    appName: "Hono Awilix App",
    baseURL: config.authUrl,
    secret: config.authSecret,
    trustedOrigins: config.trustedOrigins,
    database: drizzleAdapter(database, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      autoSignIn: false,
    },
    advanced: {
      useSecureCookies: config.nodeEnv === "production",
      database: { generateId: () => crypto.randomUUID() },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
