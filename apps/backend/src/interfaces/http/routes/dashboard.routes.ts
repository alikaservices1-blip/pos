import { Router } from "express";
import { DashboardController } from "../controllers/dashboard.controller.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";

const router = Router();
const controller = new DashboardController();

router.use(authenticate, authorize("read", "dashboard"));
router.get("/overview", controller.overview);
router.get("/sales-summary", controller.salesSummary);
router.get("/transaction-summary", controller.transactionSummary);
router.get("/low-stock-products", controller.lowStockProducts);
router.get("/revenue-chart", controller.revenueChart);
router.get("/top-selling-products", controller.topSellingProducts);
router.get("/payment-distribution", controller.paymentDistribution);

// Backward-compatible routes for older dashboard clients.
router.get("/summary", controller.overview);
router.get("/sales-chart", controller.revenueChart);

export default router;
