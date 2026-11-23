import { Router } from 'express';
import { environmentController } from '../controllers/environmentController';
import { authenticate } from '../middlewares/authMiddleware';
import { requireRole } from '../middlewares/requireRole';

const router = Router();

router.use(authenticate);
// Gestor e Admin (o Admin herda as permissões do Gestor)
router.use(requireRole(['Gestor']));

router.get('/summary', environmentController.summary);

export default router;
