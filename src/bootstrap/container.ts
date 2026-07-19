import { asClass, asFunction, asValue, createContainer, InjectionMode } from "awilix";
import { RegisterUser } from "../application/register-user.ts";
import { BetterAuthAuthenticator } from "../infrastructure/auth/better-auth-authenticator.ts";
import { createAuth, type Auth } from "../infrastructure/auth/better-auth.ts";
import type { AppConfig } from "../infrastructure/config.ts";
import { createDatabase, type Database } from "../infrastructure/database/database.ts";
import { DrizzleUserRepository } from "../infrastructure/database/drizzle-user-repository.ts";
import { createLogger, type Logger } from "../infrastructure/logger.ts";
import { createApp, type App } from "../web/app.ts";

interface Cradle {
  readonly app: App;
  readonly auth: Auth;
  readonly authenticator: BetterAuthAuthenticator;
  readonly config: AppConfig;
  readonly database: Database;
  readonly logger: Logger;
  readonly registerUser: RegisterUser;
  readonly userRepository: DrizzleUserRepository;
}

export function createAppContainer(config: AppConfig) {
  const container = createContainer<Cradle>({ injectionMode: InjectionMode.PROXY, strict: true });
  container.register({
    config: asValue(config),
    logger: asFunction(createLogger).singleton(),
    database: asFunction(createDatabase)
      .singleton()
      .disposer(async (database) => database.$client.end()),
    auth: asFunction(createAuth).singleton(),
    userRepository: asClass(DrizzleUserRepository).singleton(),
    authenticator: asClass(BetterAuthAuthenticator).singleton(),
    registerUser: asClass(RegisterUser).singleton(),
    app: asFunction(createApp).singleton(),
  });
  return container;
}
