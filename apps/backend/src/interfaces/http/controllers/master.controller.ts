import type { Request, Response } from "express";
import { prisma } from "../../../shared/prisma.js";
import { emitRealtime } from "../../../shared/socket.js";
import { getPagination, paginated } from "../utils/query.js";

const models = {
  categories: prisma.category,
  suppliers: prisma.supplier,
  customers: prisma.customer,
  taxes: prisma.tax,
  discounts: prisma.discount,
  units: prisma.unit,
  outlets: prisma.outlet,
  roles: prisma.role,
  permissions: prisma.permission
} as const;

type ModelName = keyof typeof models;

const model = (name: string) => models[name as ModelName] as any;
const routeParam = (value: string | string[]) => (Array.isArray(value) ? value[0] : value);

export class MasterController {
  list = (name: ModelName) => async (req: Request, res: Response) => {
    const { page, limit, skip } = getPagination(req.query);
    const search = String(req.query.search ?? "");
    const where =
      name === "permissions" && search
        ? {
            OR: [
              { action: { contains: search, mode: "insensitive" } },
              { subject: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } }
            ]
          }
        : search
          ? { name: { contains: search, mode: "insensitive" } }
          : {};
    const include = name === "roles" ? { permissions: { include: { permission: true } } } : undefined;
    const [data, total] = await Promise.all([
      model(name).findMany({ where, include, skip, take: limit, orderBy: name === "permissions" ? [{ subject: "asc" }, { action: "asc" }] : { createdAt: "desc" } }),
      model(name).count({ where })
    ]);
    res.json(paginated(data, total, page, limit));
  };

  create = (name: ModelName) => async (req: Request, res: Response) => {
    const created = await model(name).create({ data: req.body });
    emitRealtime("master:changed", { action: "created", entity: name, id: created.id });
    res.status(201).json(created);
  };

  update = (name: ModelName) => async (req: Request, res: Response) => {
    const updated = await model(name).update({ where: { id: req.params.id }, data: req.body });
    emitRealtime("master:changed", { action: "updated", entity: name, id: updated.id });
    res.json(updated);
  };

  remove = (name: ModelName) => async (req: Request, res: Response) => {
    const removed = await model(name).delete({ where: { id: req.params.id } });
    emitRealtime("master:changed", { action: "deleted", entity: name, id: removed.id });
    res.json(removed);
  };

  rolePermissions = async (req: Request, res: Response) => {
    const roleId = routeParam(req.params.id);
    const role = await prisma.role.findUniqueOrThrow({
      where: { id: roleId },
      include: { permissions: { include: { permission: true } } }
    });
    res.json(role);
  };

  updateRolePermissions = async (req: Request, res: Response) => {
    const roleId = routeParam(req.params.id);
    const permissionIds: string[] = Array.isArray(req.body.permissionIds) ? req.body.permissionIds.filter((id: unknown): id is string => typeof id === "string") : [];
    const role = await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId } });
      if (permissionIds.length) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
          skipDuplicates: true
        });
      }
      return tx.role.findUniqueOrThrow({
        where: { id: roleId },
        include: { permissions: { include: { permission: true } } }
      });
    });

    emitRealtime("master:changed", { action: "permissions-updated", entity: "roles", id: role.id });
    emitRealtime("auth:changed", { action: "role-permissions-updated", roleId: role.id });
    res.json(role);
  };
}
