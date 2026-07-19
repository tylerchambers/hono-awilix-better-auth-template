import pino from "pino";
import type { AppConfig } from "./config.ts";

export type Logger = ReturnType<typeof createLogger>;

export function createLogger({ config }: { readonly config: AppConfig }) {
  return pino({
    level: config.logLevel,
    redact: ["req.headers.authorization", "req.headers.cookie"],
  });
}
