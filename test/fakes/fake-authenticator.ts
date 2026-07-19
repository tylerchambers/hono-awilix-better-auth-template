import type {
  Authenticator,
  RegisterCredentials,
} from "../../src/application/ports/authenticator.ts";

export class FakeAuthenticator implements Authenticator {
  readonly registrations: RegisterCredentials[] = [];
  userId = "generated-user-id";
  async register(input: RegisterCredentials) {
    this.registrations.push(input);
    return { userId: this.userId };
  }
}
