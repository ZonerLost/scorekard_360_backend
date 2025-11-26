import type { UserRole } from "../user/user.model";

export interface RegisterInput {
  fullName: string;
  email: string;
  phone?: string;
  username: string;
  password: string;
  dateOfBirth: string;
  role?: UserRole;
  brokerCode?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
