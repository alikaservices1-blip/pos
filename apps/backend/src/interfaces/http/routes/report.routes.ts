import { Router } from "express";
import { ReportController } from "../controllers/report.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();
const controller = new ReportController();

router.use(authenticate, authorize("read", "reports"));
router.get("/sales-daily", controller.salesDaily);
router.get("/sales-by-cashier", controller.salesByCashier);
router.get("/profit-loss", controller.profitLoss);
router.get("/stock-movement", controller.stockMovement);
router.get("/export/pdf", (_req, res) => res.json({ message: "Endpoint siap dihubungkan ke generator PDF produksi." }));
router.get("/export/excel", (_req, res) => res.json({ message: "Endpoint siap dihubungkan ke generator Excel produksi." }));

export default router;
