import { describe, expect, test } from "bun:test";
import { loadConfig } from "../../src/infrastructure/config.ts";

const valid = {
  DATABASE_URL: "postgresql://localhost/app",
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("loadConfig", () => {
  test("loads safe defaults", () =>
    expect(loadConfig(valid)).toMatchObject({
      nodeEnv: "development",
      port: 3000,
      trustedOrigins: [],
    }));
  test("parses comma-separated trusted origins", () =>
    expect(
      loadConfig({ ...valid, TRUSTED_ORIGINS: "https://a.test, https://b.test" }).trustedOrigins,
    ).toEqual(["https://a.test", "https://b.test"]));
  test.each([
    { ...valid, BETTER_AUTH_SECRET: "short" },
    { ...valid, PORT: "zero" },
    { ...valid, DATABASE_URL: "nope" },
  ])("rejects invalid configuration", (environment) =>
    expect(() => loadConfig(environment)).toThrow(),
  );
});
