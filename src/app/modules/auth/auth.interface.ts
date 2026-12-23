import type { Role } from "../../../generated/prisma/enums";

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: Exclude<Role, "ADMIN">;
}

export interface ILoginPayload {
  email: string;
  password: string;
}