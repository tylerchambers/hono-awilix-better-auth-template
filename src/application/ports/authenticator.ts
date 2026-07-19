export interface RegisterCredentials {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

export interface RegistrationResult {
  readonly userId: string;
}

export interface Authenticator {
  register(input: RegisterCredentials): Promise<RegistrationResult>;
}
