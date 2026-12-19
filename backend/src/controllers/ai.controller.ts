import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { suggestProvidersForQuery } from '../services/ai.service';

export const aiSuggestSchema = z.object({
  query: z.string().trim().min(3, 'Please describe your service requirement').max(600),
  city: z.string().trim().max(80).optional(),
  locality: z.string().trim().max(100).optional(),
});

export const getAiServiceSuggestions = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { query, city, locality } = req.body;
    const result = await suggestProvidersForQuery({ query, city, locality });

    res.json({
      success: true,
      ...result,
    });
  }
);
