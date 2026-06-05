import { Router } from "express";
import { TransactionController } from "../controllers/transaction.controller.js";
import { audit } from "../middlewares/audit.middleware.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { checkoutSchema } from "../validators/transaction.validator.js";

const router = Router();
const controller = new TransactionController();

router.use(authenticate);
router.get("/", authorize("manage", "transactions"), controller.list);
router.post("/checkout", authorize("manage", ["transactions", "pos"]), validate(checkoutSchema), audit("checkout", "transaction"), controller.checkout);

export default router;
