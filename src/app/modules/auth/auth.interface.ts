import type { Role } from "../../../generated/prisma/enums";

export interface IRegisterPayload {
  name: string;
  email: string;
  password: string;
  role: Exclude<Role, "ADMIN">;
}

export interface ILoginPayload {
  email: string;
  password: string;
}


export interface IGoogleLoginPayload {
	idToken: string;
    role?:Role
}



export interface IRequestUser {
	userId: string;
	email: string;
	name: string;
	role: Role;
}
