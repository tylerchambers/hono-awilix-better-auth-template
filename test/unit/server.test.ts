import { describe, expect, test } from "bun:test";
import { startServer } from "../../src/bootstrap/server.ts";
import type { AppConfig } from "../../src/infrastructure/config.ts";

describe("HTTP server lifecycle", () => {
  test("starts, registers signal handlers, and shuts down cleanly", async () => {
    const events: string[] = [];
    const handlers = new Map<string, () => void>();
    const config: AppConfig = {
      nodeEnv: "test",
      port: 4321,
      databaseUrl: "postgresql://localhost/app",
      authSecret: "a".repeat(32),
      authUrl: "http://localhost:4321",
      trustedOrigins: [],
      logLevel: "silent",
    };
    const logger = { info: (_data: unknown, message: string) => events.push(message) };
    const container = {
      cradle: { app: { fetch: () => new Response() }, logger },
      dispose: async () => events.push("disposed"),
    };
    const server = {
      port: 4321,
      stop: async () => events.push("stopped"),
    };

    const running = startServer({
      loadConfiguration: () => config,
      createContainer: () => container as never,
      serve: ((options: { port: number }) => {
        expect(options.port).toBe(4321);
        return server;
      }) as never,
      once: ((signal: string, handler: () => void) => {
        handlers.set(signal, handler);
        return process;
      }) as never,
      exit: (() => undefined) as never,
    });

    expect(handlers.has("SIGINT")).toBeTrue();
    expect(handlers.has("SIGTERM")).toBeTrue();
    handlers.get("SIGINT")?.();
    handlers.get("SIGTERM")?.();
    await Bun.sleep(1);
    await running.shutdown("TEST");
    expect(events[0]).toBe("HTTP server listening");
    expect(events.filter((event) => event === "Shutting down")).toHaveLength(3);
    expect(events.filter((event) => event === "stopped")).toHaveLength(3);
    expect(events.filter((event) => event === "disposed")).toHaveLength(3);
  });
});
