import { Router } from 'express';
import { graphService } from '../services/graphService.js';
import { asyncHandler, classifyDbError } from './helpers.js';

const router = Router();

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    res.json(await graphService.overview());
  })
);

router.post(
  '/ping',
  asyncHandler(async (_req, res) => {
    const ok = await graphService.ping();
    res.json({ ok, time: new Date().toISOString() });
  })
);

export default router;