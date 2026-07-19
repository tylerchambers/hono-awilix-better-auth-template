import type { Authenticator, RegisterCredentials } from "../../application/ports/authenticator.ts";
import type { Auth } from "./better-auth.ts";

export class BetterAuthAuthenticator implements Authenticator {
  readonly #auth: Auth;

  constructor({ auth }: { readonly auth: Auth }) {
    this.#auth = auth;
  }

  async register(input: RegisterCredentials): Promise<{ readonly userId: string }> {
    const result = await this.#auth.api.signUpEmail({ body: input });
    return { userId: result.user.id };
  }
}
