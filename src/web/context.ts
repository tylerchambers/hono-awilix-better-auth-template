import type { RegisterUser } from "../application/register-user.ts";
import type { Auth } from "../infrastructure/auth/better-auth.ts";
import type { Logger } from "../infrastructure/logger.ts";

export interface WebDependencies {
  readonly auth: Auth;
  readonly logger: Logger;
  readonly registerUser: RegisterUser;
}

export type AppEnvironment = { Variables: { requestId: string } };
