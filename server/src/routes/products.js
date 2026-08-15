import { Router } from 'express';
import { graphService } from '../services/graphService.js';
import { asyncHandler } from './helpers.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await graphService.listProducts());
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const detail = await graphService.productDetail(req.params.id);
    if (!detail) return res.status(404).json({ message: 'Product not found' });
    const subgraph = await graphService.productSubgraph(req.params.id);
    res.json({ ...detail, subgraph });
  })
);

export default router;