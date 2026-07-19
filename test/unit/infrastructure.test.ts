import { describe, expect, test } from "bun:test";
import { createAppContainer } from "../../src/bootstrap/container.ts";
import { User, type UserId } from "../../src/domain/user.ts";
import { BetterAuthAuthenticator } from "../../src/infrastructure/auth/better-auth-authenticator.ts";
import { createAuth } from "../../src/infrastructure/auth/better-auth.ts";
import type { AppConfig } from "../../src/infrastructure/config.ts";
import { createDatabase } from "../../src/infrastructure/database/database.ts";
import { DrizzleUserRepository } from "../../src/infrastructure/database/drizzle-user-repository.ts";
import { getTableConfig } from "drizzle-orm/pg-core";
import { schema } from "../../src/infrastructure/database/schema.ts";
import { createLogger } from "../../src/infrastructure/logger.ts";

const config: AppConfig = {
  nodeEnv: "test",
  port: 3000,
  databaseUrl: "postgresql://localhost/app",
  authSecret: "a".repeat(32),
  authUrl: "http://localhost:3000",
  trustedOrigins: ["https://app.test"],
  logLevel: "silent",
};

const row = {
  id: "user-1",
  email: "user@example.com",
  name: "User",
  emailVerified: false,
  image: null,
  createdAt: new Date("2025-01-01"),
  updatedAt: new Date("2025-01-02"),
};

describe("infrastructure adapters", () => {
  test("maps database rows and missing users", async () => {
    const results = [row, null, row, null];
    const database = {
      query: { user: { findFirst: async () => results.shift() } },
    } as never;
    const repository = new DrizzleUserRepository({ database });

    expect(await repository.findById("user-1" as UserId)).toEqual(
      new User({ ...row, id: "user-1" as UserId }),
    );
    expect(await repository.findById("missing" as UserId)).toBeNull();
    expect(await repository.findByEmail("user@example.com")).toBeInstanceOf(User);
    expect(await repository.findByEmail("missing@example.com")).toBeNull();
  });

  test("delegates credential registration to Better Auth", async () => {
    const calls: unknown[] = [];
    const auth = {
      api: {
        signUpEmail: async (input: unknown) => {
          calls.push(input);
          return { user: { id: "auth-user" } };
        },
      },
    } as never;
    const authenticator = new BetterAuthAuthenticator({ auth });
    const input = { email: "user@example.com", name: "User", password: "long-password" };
    await expect(authenticator.register(input)).resolves.toEqual({ userId: "auth-user" });
    expect(calls).toEqual([{ body: input }]);
  });

  test("constructs database, auth, logger, and application container", async () => {
    const database = createDatabase({ config });
    expect(database.query.user).toBeDefined();
    await database.$client.end();

    const auth = createAuth({ config, database: {} as never });
    expect(auth.options.trustedOrigins).toEqual(["https://app.test"]);
    expect(auth.options.advanced?.database?.generateId?.()).toBeString();
    expect(createLogger({ config }).level).toBe("silent");

    const container = createAppContainer(config);
    expect(container.cradle.app).toBeDefined();
    expect(container.cradle.registerUser).toBeInstanceOf(Object);
    await container.dispose();
  });

  test("exports all Better Auth database tables", () => {
    expect(Object.keys(schema)).toEqual(["user", "session", "account", "verification"]);
    for (const table of Object.values(schema)) {
      const tableConfig = getTableConfig(table);
      expect(tableConfig.name).toBeString();
      for (const foreignKey of tableConfig.foreignKeys)
        expect(foreignKey.reference()).toBeDefined();
    }
  });
});
