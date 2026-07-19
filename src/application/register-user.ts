import { EmailAlreadyRegistered } from "./errors.ts";
import type { Authenticator, RegisterCredentials } from "./ports/authenticator.ts";
import type { UserRepository } from "./ports/user-repository.ts";

export interface RegisterUserDependencies {
  readonly authenticator: Authenticator;
  readonly userRepository: UserRepository;
}

export class RegisterUser {
  readonly #authenticator: Authenticator;
  readonly #userRepository: UserRepository;

  constructor({ authenticator, userRepository }: RegisterUserDependencies) {
    this.#authenticator = authenticator;
    this.#userRepository = userRepository;
  }

  async execute(input: RegisterCredentials): Promise<{ readonly userId: string }> {
    const email = input.email.trim().toLowerCase();
    if (await this.#userRepository.findByEmail(email)) throw new EmailAlreadyRegistered();
    return this.#authenticator.register({ ...input, email, name: input.name.trim() });
  }
}
