import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";
import { createAppContainer } from "../../src/bootstrap/container.ts";
import { loadConfig } from "../../src/infrastructure/config.ts";

const canRun = Boolean(
  process.env.DATABASE_URL && process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_URL,
);
const integration = canRun ? describe : describe.skip;

integration("registration integration", () => {
  const container = canRun ? createAppContainer(loadConfig()) : undefined;
  const requireContainer = () => {
    if (!container) throw new Error("Integration database is not configured");
    return container;
  };
  beforeAll(async () => {
    await requireContainer().cradle.database.execute(
      sql`truncate table "verification", "session", "account", "user" cascade`,
    );
  });
  afterAll(async () => {
    await container?.dispose();
  });

  test("persists a Better Auth user and credential account", async () => {
    const appContainer = requireContainer();
    const response = await appContainer.cradle.app.request("/v1/registrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "integration@example.com",
        name: "Integration User",
        password: "very-secure-password",
      }),
    });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { userId: string };
    const user = await appContainer.cradle.userRepository.findByEmail("integration@example.com");
    expect(String(user?.id)).toBe(body.userId);
    expect(user?.name).toBe("Integration User");
    const accounts = await appContainer.cradle.database.query.account.findMany();
    expect(accounts).toHaveLength(1);
    expect(accounts[0]?.providerId).toBe("credential");
    expect(accounts[0]?.password).not.toContain("very-secure-password");
  });

  test("rejects duplicate registration", async () => {
    const response = await requireContainer().cradle.app.request("/v1/registrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "INTEGRATION@example.com",
        name: "Duplicate",
        password: "very-secure-password",
      }),
    });
    expect(response.status).toBe(409);
  });
});
