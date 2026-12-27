export type UserRole = "user" | "admin";

export type SessionUser = {
  username: string;
  role: UserRole;
};