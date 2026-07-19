export class EmailAlreadyRegistered extends Error {
  constructor() {
    super("An account with that email already exists");
    this.name = "EmailAlreadyRegistered";
  }
}
