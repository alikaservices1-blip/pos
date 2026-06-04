import { Router } from "express";
import { InventoryController } from "../controllers/inventory.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();
const controller = new InventoryController();

router.use(authenticate, authorize("manage", "inventory"));
router.get("/", controller.list);
router.post("/movements", controller.move);

export default router;
