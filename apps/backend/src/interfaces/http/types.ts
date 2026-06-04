import type { Role, User } from "@prisma/client";

export type AuthUser = User & { role: Role & { permissions?: { permission: { action: string; subject: string } }[] } };
export type RequestAuth = { userId: string; sessionId: string; jti: string };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      auth?: RequestAuth;
    }
  }
}
