import { Router } from 'express';
import { graphService } from '../services/graphService.js';
import { asyncHandler } from './helpers.js';

const router = Router();

router.get(
  '/single-source',
  asyncHandler(async (_req, res) => {
    res.json(await graphService.singleSourceRisks());
  })
);

router.get(
  '/concentration',
  asyncHandler(async (_req, res) => {
    res.json(await graphService.impactConcentration());
  })
);

export default router;