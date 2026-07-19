import type { User, UserId } from "../../domain/user.ts";

export interface UserRepository {
  findById(id: UserId): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}
