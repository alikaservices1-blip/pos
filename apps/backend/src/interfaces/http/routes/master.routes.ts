import { Router } from "express";
import { MasterController } from "../controllers/master.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();
const controller = new MasterController();
const entities = ["categories", "suppliers", "customers", "taxes", "discounts", "units", "outlets", "roles", "permissions"] as const;

router.use(authenticate);

router.get("/roles/:id/permissions", authorize("manage", "settings"), controller.rolePermissions);
router.put("/roles/:id/permissions", authorize("manage", "settings"), controller.updateRolePermissions);

for (const entity of entities) {
  const subject = entity === "outlets" ? "outlets" : entity === "roles" || entity === "permissions" ? "settings" : "products";
  router.get(`/${entity}`, authorize("manage", subject), controller.list(entity));
  router.post(`/${entity}`, authorize("manage", subject), controller.create(entity));
  router.put(`/${entity}/:id`, authorize("manage", subject), controller.update(entity));
  router.delete(`/${entity}/:id`, authorize("manage", subject), controller.remove(entity));
}

export default router;
