import type { UserRepository } from "../../src/application/ports/user-repository.ts";
import type { User, UserId } from "../../src/domain/user.ts";

export class FakeUserRepository implements UserRepository {
  readonly users: User[] = [];
  async findById(id: UserId) {
    return this.users.find((user) => user.id === id) ?? null;
  }
  async findByEmail(email: string) {
    return this.users.find((user) => user.email === email) ?? null;
  }
}
