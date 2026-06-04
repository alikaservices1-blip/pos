import { Router } from "express";
import authRoutes from "./auth.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import inventoryRoutes from "./inventory.routes.js";
import masterRoutes from "./master.routes.js";
import productRoutes from "./product.routes.js";
import reportRoutes from "./report.routes.js";
import transactionRoutes from "./transaction.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok", uptime: process.uptime() }));
router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/products", productRoutes);
router.use("/transactions", transactionRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/reports", reportRoutes);
router.use("/master", masterRoutes);

export default router;
