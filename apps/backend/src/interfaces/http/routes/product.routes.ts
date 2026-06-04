import { Router } from "express";
import multer from "multer";
import { env } from "../../../shared/env.js";
import { ProductController } from "../controllers/product.controller.js";
import { audit } from "../middlewares/audit.middleware.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { productCreateSchema, productUpdateSchema } from "../validators/product.validator.js";

const router = Router();
const upload = multer({ dest: env.UPLOAD_DIR });
const controller = new ProductController();

router.use(authenticate);
router.get("/", authorize("manage", "products"), controller.list);
router.post("/", authorize("manage", "products"), upload.single("image"), validate(productCreateSchema), audit("create", "product"), controller.create);
router.put("/:id", authorize("manage", "products"), upload.single("image"), validate(productUpdateSchema), audit("update", "product"), controller.update);
router.delete("/:id", authorize("manage", "products"), audit("delete", "product"), controller.delete);

export default router;
