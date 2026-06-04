import type { Request, Response } from "express";
import { ProductService } from "../../../application/services/product.service.js";

const productService = new ProductService();

export class ProductController {
  list = async (req: Request, res: Response) => res.json(await productService.list(req.query));

  create = async (req: Request, res: Response) => {
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    res.status(201).json(await productService.create({ ...req.body, imageUrl }, { outletId: req.user?.outletId }));
  };

  update = async (req: Request, res: Response) => {
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const { initialStock: _initialStock, ...body } = req.body;
    res.json(await productService.update(String(req.params.id), { ...body, ...(imageUrl ? { imageUrl } : {}) }));
  };

  delete = async (req: Request, res: Response) => res.json(await productService.delete(String(req.params.id)));
}
