import { Router } from 'express';
import { environmentController } from '../controllers/environmentController';
import { authenticate } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/requireRole';
import { environmentAskRateLimit } from '../middlewares/rateLimit';

const router = Router();

router.use(authenticate);
router.use(requireRole(['Gestor']));

router.get('/summary', environmentController.summary);
router.get('/crossing', environmentController.crossing);
router.post('/refresh', environmentController.refresh);
router.post('/ask', environmentAskRateLimit, environmentController.ask);

export default router;
