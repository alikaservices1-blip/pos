import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Prisma, UserStatus } from "@prisma/client";
import { AppError } from "../../shared/errors.js";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../shared/env.js";
import {
  compareToken,
  createOpaqueToken,
  createTokenId,
  decodeJwtExpiry,
  hashToken,
  signAccessToken,
  signRefreshToken,
  type RefreshTokenPayload
} from "./token.service.js";

type RequestMeta = {
  ipAddress?: string;
  userAgent?: string;
  deviceId?: string;
  deviceName?: string;
};

const userInclude = { role: { include: { permissions: { include: { permission: true } } } }, outlet: true } as const;
type AuthUserWithRelations = Prisma.UserGetPayload<{ include: typeof userInclude }>;

const toAuthUser = (user: AuthUserWithRelations | null) => {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.name,
    outlet: user.outlet?.name,
    outletId: user.outletId,
    emailVerifiedAt: user.emailVerifiedAt,
    permissions: user.role.permissions.map((p) => `${p.permission.action}:${p.permission.subject}`)
  };
};

export class AuthService {
  async login(email: string, password: string, meta: RequestMeta = {}) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail }, include: userInclude });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      await prisma.loginHistory.create({
        data: {
          userId: user?.id,
          email: normalizedEmail,
          success: false,
          failureCode: "INVALID_CREDENTIALS",
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          deviceName: meta.deviceName
        }
      });
      throw new AppError(401, "Email atau password salah", "INVALID_CREDENTIALS");
    }

    if (user.status !== "ACTIVE") {
      await prisma.loginHistory.create({
        data: {
          userId: user.id,
          email: normalizedEmail,
          success: false,
          failureCode: "USER_INACTIVE",
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          deviceName: meta.deviceName
        }
      });
      throw new AppError(403, "User tidak aktif", "USER_INACTIVE");
    }

    const tokenFamily = createTokenId();
    const refreshJti = createTokenId();
    const session = await prisma.authSession.create({
      data: {
        userId: user.id,
        tokenFamily,
        currentJti: refreshJti,
        refreshTokenHash: "pending",
        deviceId: meta.deviceId,
        deviceName: meta.deviceName,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
      }
    });

    const accessToken = signAccessToken(user.id, session.id);
    const refreshToken = signRefreshToken(user.id, session.id, tokenFamily, refreshJti);
    await prisma.authSession.update({
      where: { id: session.id },
      data: { refreshTokenHash: await hashToken(refreshToken), expiresAt: decodeJwtExpiry(refreshToken) }
    });
    await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash: await hashToken(refreshToken) } });
    await prisma.loginHistory.create({
      data: {
        userId: user.id,
        email: normalizedEmail,
        success: true,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        deviceName: meta.deviceName
      }
    });

    return { accessToken, refreshToken, user: toAuthUser(user) };
  }

  async register(input: { name: string; email: string; password: string; roleId: string; outletId?: string | null; status?: UserStatus }) {
    const email = input.email.trim().toLowerCase();
    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) throw new AppError(409, "Email sudah digunakan", "EMAIL_ALREADY_USED");

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        roleId: input.roleId,
        outletId: input.outletId ?? null,
        status: input.status ?? "ACTIVE"
      },
      select: { id: true, name: true, email: true, status: true, roleId: true, outletId: true, createdAt: true }
    });
    await this.createEmailVerificationToken(user.id);
    return user;
  }

  async users(search = "") {
    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { role: { name: { contains: search, mode: "insensitive" } } },
            { outlet: { name: { contains: search, mode: "insensitive" } } }
          ]
        }
      : {};

    return prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        roleId: true,
        outletId: true,
        createdAt: true,
        updatedAt: true,
        role: { select: { id: true, name: true } },
        outlet: { select: { id: true, name: true } },
        sessions: {
          where: { revokedAt: null, expiresAt: { gt: new Date() } },
          select: { id: true },
          take: 1
        }
      }
    });
  }

  async updateUser(
    id: string,
    input: { name?: string; email?: string; password?: string; roleId?: string; outletId?: string | null; status?: UserStatus }
  ) {
    const data: Prisma.UserUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) data.email = input.email.trim().toLowerCase();
    if (input.password) data.passwordHash = await bcrypt.hash(input.password, 12);
    if (input.status !== undefined) data.status = input.status;
    if (input.roleId !== undefined) data.role = { connect: { id: input.roleId } };
    if (input.outletId !== undefined) data.outlet = input.outletId ? { connect: { id: input.outletId } } : { disconnect: true };

    return prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        roleId: true,
        outletId: true,
        role: { select: { id: true, name: true } },
        outlet: { select: { id: true, name: true } }
      }
    });
  }

  async removeUser(id: string) {
    await prisma.authSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: "USER_DISABLED" }
    });
    return this.updateUser(id, { status: "INACTIVE" });
  }

  allSessions() {
    return prisma.authSession.findMany({
      orderBy: { lastUsedAt: "desc" },
      take: 200,
      select: {
        id: true,
        deviceId: true,
        deviceName: true,
        ipAddress: true,
        userAgent: true,
        lastUsedAt: true,
        expiresAt: true,
        revokedAt: true,
        revokedReason: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
            role: { select: { id: true, name: true } },
            outlet: { select: { id: true, name: true } }
          }
        }
      }
    });
  }

  async operatorStatus() {
    const now = new Date();
    const onlineWindow = new Date(now.getTime() - 1000 * 60 * 15);
    const users = await prisma.user.findMany({
      orderBy: [{ status: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        role: { select: { id: true, name: true } },
        outlet: { select: { id: true, code: true, name: true } },
        outletId: true,
        sessions: {
          where: { revokedAt: null, expiresAt: { gt: now } },
          orderBy: { lastUsedAt: "desc" },
          select: {
            id: true,
            deviceName: true,
            ipAddress: true,
            userAgent: true,
            lastUsedAt: true,
            expiresAt: true,
            createdAt: true
          }
        }
      }
    });

    const operators = users.map((user) => {
      const latestSession = user.sessions[0] ?? null;
      const isOnline = Boolean(latestSession && latestSession.lastUsedAt >= onlineWindow);
      const isOnDuty = user.status === "ACTIVE" && isOnline;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
        role: user.role,
        outlet: user.outlet,
        outletId: user.outletId,
        isOnline,
        isOnDuty,
        activeSessionCount: user.sessions.length,
        lastActiveAt: latestSession?.lastUsedAt ?? null,
        currentSession: latestSession
      };
    });

    return {
      summary: {
        totalUsers: operators.length,
        activeUsers: operators.filter((user) => user.status === "ACTIVE").length,
        onlineUsers: operators.filter((user) => user.isOnline).length,
        onDutyUsers: operators.filter((user) => user.isOnDuty).length,
        outletCount: new Set(operators.map((user) => user.outletId).filter(Boolean)).size
      },
      operators
    };
  }

  async revokeSession(id: string) {
    return prisma.authSession.update({
      where: { id },
      data: { revokedAt: new Date(), revokedReason: "ADMIN_REVOKED" },
      select: { id: true, revokedAt: true, revokedReason: true }
    });
  }

  async refresh(refreshToken: string, meta: RequestMeta = {}) {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
    if (payload.type !== "refresh") throw new AppError(401, "Refresh token tidak valid", "INVALID_REFRESH_TOKEN");

    const blacklisted = await prisma.tokenBlacklist.findUnique({ where: { jti: payload.jti } });
    if (blacklisted) throw new AppError(401, "Refresh token sudah dicabut", "TOKEN_REVOKED");

    const session = await prisma.authSession.findUnique({ where: { id: payload.sid }, include: { user: { include: userInclude } } });
    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new AppError(401, "Session tidak aktif", "SESSION_EXPIRED");
    }
    if (session.tokenFamily !== payload.family || session.currentJti !== payload.jti || !(await compareToken(refreshToken, session.refreshTokenHash))) {
      await prisma.authSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date(), revokedReason: "REFRESH_TOKEN_REUSE_DETECTED" }
      });
      throw new AppError(401, "Refresh token reuse terdeteksi", "REFRESH_REUSE_DETECTED");
    }

    const nextRefreshJti = createTokenId();
    const accessToken = signAccessToken(session.userId, session.id);
    const nextRefreshToken = signRefreshToken(session.userId, session.id, session.tokenFamily, nextRefreshJti);
    const nextRefreshTokenHash = await hashToken(nextRefreshToken);

    await prisma.$transaction([
      prisma.tokenBlacklist.create({
        data: { jti: payload.jti, userId: session.userId, sessionId: session.id, reason: "ROTATED", expiresAt: decodeJwtExpiry(refreshToken) }
      }),
      prisma.authSession.update({
        where: { id: session.id },
        data: {
          currentJti: nextRefreshJti,
          refreshTokenHash: nextRefreshTokenHash,
          expiresAt: decodeJwtExpiry(nextRefreshToken),
          lastUsedAt: new Date(),
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        }
      })
    ]);

    return { accessToken, refreshToken: nextRefreshToken, user: toAuthUser(session.user) };
  }

  async logout(userId: string, sessionId?: string, accessJti?: string) {
    if (accessJti) {
      await prisma.tokenBlacklist.upsert({
        where: { jti: accessJti },
        create: { jti: accessJti, userId, sessionId, reason: "LOGOUT", expiresAt: new Date(Date.now() + 1000 * 60 * 20) },
        update: {}
      });
    }
    if (sessionId) {
      await prisma.authSession.updateMany({
        where: { id: sessionId, userId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: "LOGOUT" }
      });
    }
    await prisma.user.update({ where: { id: userId }, data: { refreshTokenHash: null } });
    return { success: true };
  }

  async logoutAll(userId: string) {
    await prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: "LOGOUT_ALL" }
    });
    await prisma.user.update({ where: { id: userId }, data: { refreshTokenHash: null } });
    return { success: true };
  }

  sessions(userId: string) {
    return prisma.authSession.findMany({
      where: { userId },
      orderBy: { lastUsedAt: "desc" },
      select: { id: true, deviceId: true, deviceName: true, ipAddress: true, userAgent: true, lastUsedAt: true, expiresAt: true, revokedAt: true, createdAt: true }
    });
  }

  loginHistory(userId: string) {
    return prisma.loginHistory.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) return { success: true };
    const resetToken = createOpaqueToken();
    await prisma.user.update({
      where: { id: user.id },
      data: { resetTokenHash: await hashToken(resetToken), resetTokenExpires: new Date(Date.now() + 1000 * 60 * 30) }
    });
    return { success: true, resetToken: env.NODE_ENV === "production" ? undefined : resetToken };
  }

  async createEmailVerificationToken(userId: string) {
    const token = createOpaqueToken();
    await prisma.emailVerificationToken.create({
      data: { userId, tokenHash: await hashToken(token), expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24) }
    });
    return env.NODE_ENV === "production" ? { success: true } : { success: true, verificationToken: token };
  }

  async verifyEmail(userId: string, token: string) {
    const tokens = await prisma.emailVerificationToken.findMany({ where: { userId, usedAt: null, expiresAt: { gt: new Date() } } });
    const matched = await Promise.all(tokens.map(async (item) => ((await compareToken(token, item.tokenHash)) ? item : null))).then((items) => items.find(Boolean));
    if (!matched) throw new AppError(422, "Token verifikasi email tidak valid", "INVALID_EMAIL_TOKEN");
    await prisma.$transaction([
      prisma.emailVerificationToken.update({ where: { id: matched.id }, data: { usedAt: new Date() } }),
      prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } })
    ]);
    return { success: true };
  }
}
