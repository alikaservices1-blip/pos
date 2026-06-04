import type { Request, Response } from "express";
import { dashboardService } from "../../../application/services/dashboard.service.js";

const getDashboardFilters = (req: Request) => ({
  days: req.query.days ? Number(req.query.days) : undefined,
  outletId: typeof req.query.outletId === "string" ? req.query.outletId : req.user?.outletId ?? null
});

export class DashboardController {
  overview = async (req: Request, res: Response) => {
    res.json(await dashboardService.overview(getDashboardFilters(req)));
  };

  salesSummary = async (req: Request, res: Response) => {
    res.json(await dashboardService.salesSummary(getDashboardFilters(req)));
  };

  transactionSummary = async (req: Request, res: Response) => {
    res.json(await dashboardService.transactionSummary(getDashboardFilters(req)));
  };

  lowStockProducts = async (req: Request, res: Response) => {
    res.json(await dashboardService.lowStockProducts(getDashboardFilters(req)));
  };

  revenueChart = async (req: Request, res: Response) => {
    res.json(await dashboardService.revenueChart(getDashboardFilters(req)));
  };

  topSellingProducts = async (req: Request, res: Response) => {
    res.json(await dashboardService.topSellingProducts(getDashboardFilters(req)));
  };

  paymentDistribution = async (req: Request, res: Response) => {
    res.json(await dashboardService.paymentDistribution(getDashboardFilters(req)));
  };
}
