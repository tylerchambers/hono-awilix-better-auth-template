import { eq } from "drizzle-orm";
import type { UserRepository } from "../../application/ports/user-repository.ts";
import { User, type UserId } from "../../domain/user.ts";
import type { Database } from "./database.ts";
import { user } from "./schema.ts";

export class DrizzleUserRepository implements UserRepository {
  readonly #database: Database;

  constructor({ database }: { readonly database: Database }) {
    this.#database = database;
  }

  async findById(id: UserId): Promise<User | null> {
    const row = await this.#database.query.user.findFirst({ where: eq(user.id, id) });
    return row ? new User({ ...row, id: row.id as UserId }) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.#database.query.user.findFirst({ where: eq(user.email, email) });
    return row ? new User({ ...row, id: row.id as UserId }) : null;
  }
}
