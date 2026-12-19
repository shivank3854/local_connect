import { Router } from 'express';
import { aiSuggestSchema, getAiServiceSuggestions } from '../controllers/ai.controller';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

router.post('/suggest', validateBody(aiSuggestSchema), getAiServiceSuggestions);

export default router;
