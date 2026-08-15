import { Router } from 'express';
import { graphService } from '../services/graphService.js';
import { asyncHandler } from './helpers.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await graphService.listSuppliers());
  })
);

router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const query = String(req.query.q || '').trim();
    if (!query) return res.json([]);
    res.json(await graphService.searchSuppliers(query));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const supplier = await graphService.supplierDetail(req.params.id);
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });

    const [items, backups, backfill] = await Promise.all([
      graphService.supplierItems(req.params.id),
      graphService.supplierBackups(req.params.id),
      graphService.backfillCandidates(req.params.id),
    ]);

    res.json({ ...supplier, items, backups, backfill });
  })
);

export default router;