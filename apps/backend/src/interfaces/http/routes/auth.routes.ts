import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AuthController } from "../controllers/auth.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../middlewares/async-handler.js";
import { validate } from "../middlewares/validate.middleware.js";
import { forgotPasswordSchema, loginSchema, refreshSchema, registerSchema, updateUserSchema, verifyEmailSchema } from "../validators/auth.validator.js";

const router = Router();
const controller = new AuthController();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

router.post("/login", authLimiter, validate(loginSchema), asyncHandler(controller.login));
router.post("/register", authenticate, authorize("manage", "settings"), validate(registerSchema), asyncHandler(controller.register));
router.get("/admin/users", authenticate, authorize("manage", "settings"), asyncHandler(controller.users));
router.put("/admin/users/:id", authenticate, authorize("manage", "settings"), validate(updateUserSchema), asyncHandler(controller.updateUser));
router.delete("/admin/users/:id", authenticate, authorize("manage", "settings"), asyncHandler(controller.removeUser));
router.get("/admin/operator-status", authenticate, authorize("manage", "settings"), asyncHandler(controller.operatorStatus));
router.get("/admin/sessions", authenticate, authorize("manage", "settings"), asyncHandler(controller.allSessions));
router.post("/admin/sessions/:id/revoke", authenticate, authorize("manage", "settings"), asyncHandler(controller.revokeSession));
router.post("/refresh", authLimiter, validate(refreshSchema), asyncHandler(controller.refresh));
router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), asyncHandler(controller.forgotPassword));
router.get("/me", authenticate, asyncHandler(controller.me));
router.post("/logout", authenticate, asyncHandler(controller.logout));
router.post("/logout-all", authenticate, asyncHandler(controller.logoutAll));
router.get("/sessions", authenticate, asyncHandler(controller.sessions));
router.get("/login-history", authenticate, asyncHandler(controller.loginHistory));
router.post("/email-verification/resend", authenticate, asyncHandler(controller.resendEmailVerification));
router.post("/email-verification/verify", authenticate, validate(verifyEmailSchema), asyncHandler(controller.verifyEmail));

export default router;
