import type { Request, Response } from "express";
import { AuthService } from "../../../application/services/auth.service.js";
import { emitRealtime } from "../../../shared/socket.js";

const authService = new AuthService();
const refreshCookieName = "pos_refresh";

const requestMeta = (req: Request) => ({
  ipAddress: req.ip,
  userAgent: req.headers["user-agent"],
  deviceId: req.body.deviceId,
  deviceName: req.body.deviceName
});

const setRefreshCookie = (res: Response, refreshToken: string) => {
  res.cookie(refreshCookieName, refreshToken, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: 1000 * 60 * 60 * 24 * 7
  });
};

const routeParam = (value: string | string[]) => (Array.isArray(value) ? value[0] : value);

export class AuthController {
  login = async (req: Request, res: Response) => {
    const result = await authService.login(req.body.email, req.body.password, requestMeta(req));
    setRefreshCookie(res, result.refreshToken);
    res.json(result);
  };

  register = async (req: Request, res: Response) => {
    const user = await authService.register(req.body);
    emitRealtime("auth:changed", { action: "user-created", userId: user.id });
    res.status(201).json(user);
  };
  users = async (req: Request, res: Response) => res.json(await authService.users(String(req.query.search ?? "")));
  updateUser = async (req: Request, res: Response) => {
    const user = await authService.updateUser(routeParam(req.params.id), req.body);
    emitRealtime("auth:changed", { action: "user-updated", userId: user.id });
    res.json(user);
  };
  removeUser = async (req: Request, res: Response) => {
    const user = await authService.removeUser(routeParam(req.params.id));
    emitRealtime("auth:changed", { action: "user-disabled", userId: user.id });
    res.json(user);
  };
  allSessions = async (_req: Request, res: Response) => res.json(await authService.allSessions());
  operatorStatus = async (_req: Request, res: Response) => res.json(await authService.operatorStatus());
  revokeSession = async (req: Request, res: Response) => {
    const session = await authService.revokeSession(routeParam(req.params.id));
    emitRealtime("auth:changed", { action: "session-revoked", sessionId: session.id });
    res.json(session);
  };
  refresh = async (req: Request, res: Response) => {
    const refreshToken = req.body.refreshToken ?? req.cookies?.[refreshCookieName];
    const result = await authService.refresh(refreshToken, requestMeta(req));
    setRefreshCookie(res, result.refreshToken);
    res.json(result);
  };

  logout = async (req: Request, res: Response) => {
    res.clearCookie(refreshCookieName, { path: "/api/auth" });
    const result = await authService.logout(req.user!.id, req.auth?.sessionId, req.auth?.jti);
    emitRealtime("auth:changed", { action: "session-closed", userId: req.user!.id });
    res.json(result);
  };

  logoutAll = async (req: Request, res: Response) => {
    res.clearCookie(refreshCookieName, { path: "/api/auth" });
    const result = await authService.logoutAll(req.user!.id);
    emitRealtime("auth:changed", { action: "sessions-closed", userId: req.user!.id });
    res.json(result);
  };

  me = async (req: Request, res: Response) => {
    const user = req.user!;
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
      outletId: user.outletId,
      emailVerifiedAt: user.emailVerifiedAt,
      permissions: user.role.permissions?.map((p) => `${p.permission.action}:${p.permission.subject}`) ?? []
    });
  };
  forgotPassword = async (req: Request, res: Response) => res.json(await authService.forgotPassword(req.body.email));
  sessions = async (req: Request, res: Response) => res.json(await authService.sessions(req.user!.id));
  loginHistory = async (req: Request, res: Response) => res.json(await authService.loginHistory(req.user!.id));
  resendEmailVerification = async (req: Request, res: Response) => res.json(await authService.createEmailVerificationToken(req.user!.id));
  verifyEmail = async (req: Request, res: Response) => res.json(await authService.verifyEmail(req.user!.id, req.body.token));
}
