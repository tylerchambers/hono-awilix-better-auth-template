import { describe, expect, test } from "bun:test";
import { EmailAlreadyRegistered } from "../../src/application/errors.ts";
import { RegisterUser } from "../../src/application/register-user.ts";
import { User, type UserId } from "../../src/domain/user.ts";
import { FakeAuthenticator } from "../fakes/fake-authenticator.ts";
import { FakeUserRepository } from "../fakes/fake-user-repository.ts";

describe("RegisterUser", () => {
  test("registers normalized credentials", async () => {
    const authenticator = new FakeAuthenticator();
    const useCase = new RegisterUser({ authenticator, userRepository: new FakeUserRepository() });
    await expect(
      useCase.execute({
        email: "  USER@Example.COM ",
        name: " Tyler ",
        password: "very-secure-password",
      }),
    ).resolves.toEqual({ userId: "generated-user-id" });
    expect(authenticator.registrations).toEqual([
      { email: "user@example.com", name: "Tyler", password: "very-secure-password" },
    ]);
  });

  test("rejects an existing email without invoking authentication", async () => {
    const authenticator = new FakeAuthenticator();
    const repository = new FakeUserRepository();
    repository.users.push(
      new User({
        id: "user-1" as UserId,
        email: "user@example.com",
        name: "Tyler",
        emailVerified: false,
        image: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    const useCase = new RegisterUser({ authenticator, userRepository: repository });
    await expect(
      useCase.execute({
        email: "USER@example.com",
        name: "Tyler",
        password: "very-secure-password",
      }),
    ).rejects.toBeInstanceOf(EmailAlreadyRegistered);
    expect(authenticator.registrations).toHaveLength(0);
  });
});
