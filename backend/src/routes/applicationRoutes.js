import { Router } from 'express';
import { list, create } from '../controllers/applicationController.js';
import { requireSession, requireProfile, allowRoles } from '../middlewares/auth.js';

const router = Router();
router.use(requireSession, requireProfile);
router.get('/', allowRoles('student', 'supervisor', 'administrator'), list);
router.post('/', allowRoles('student'), create);
export default router;
