import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { AppConfig } from "../config.ts";
import { schema } from "./schema.ts";

export type Database = ReturnType<typeof createDatabase>;

export function createDatabase({ config }: { readonly config: AppConfig }) {
  const client = postgres(config.databaseUrl, { max: config.nodeEnv === "test" ? 1 : 10 });
  return drizzle(client, { schema });
}
