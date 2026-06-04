import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { env } from "../../shared/env.js";

export type AccessTokenPayload = { sub: string; sid: string; jti: string; type: "access" };
export type RefreshTokenPayload = { sub: string; sid: string; jti: string; family: string; type: "refresh" };

export const createTokenId = () => crypto.randomUUID();
export const createOpaqueToken = () => crypto.randomBytes(32).toString("base64url");

export const signAccessToken = (userId: string, sessionId: string, jti = createTokenId()) =>
  jwt.sign({ sub: userId, sid: sessionId, jti, type: "access" } satisfies AccessTokenPayload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
  });

export const signRefreshToken = (userId: string, sessionId: string, tokenFamily: string, jti = createTokenId()) =>
  jwt.sign({ sub: userId, sid: sessionId, family: tokenFamily, jti, type: "refresh" } satisfies RefreshTokenPayload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"]
  });

export const hashToken = (token: string) => bcrypt.hash(token, 12);
export const compareToken = (token: string, hash: string) => bcrypt.compare(token, hash);

export const decodeJwtExpiry = (token: string) => {
  const decoded = jwt.decode(token) as { exp?: number } | null;
  return new Date((decoded?.exp ?? Math.floor(Date.now() / 1000)) * 1000);
};
