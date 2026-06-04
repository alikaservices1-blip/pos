import { z } from "zod";

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    deviceId: z.string().optional(),
    deviceName: z.string().max(120).optional()
  })
});

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    roleId: z.string(),
    outletId: z.string().nullable().optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional()
  })
});

export const updateUserSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).optional().or(z.literal("")),
    roleId: z.string().optional(),
    outletId: z.string().nullable().optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional()
  })
});

export const refreshSchema = z.object({ body: z.object({ refreshToken: z.string().min(20).optional() }) });
export const forgotPasswordSchema = z.object({ body: z.object({ email: z.string().email() }) });
export const verifyEmailSchema = z.object({ body: z.object({ token: z.string().min(20) }) });
