import { Router } from 'express';
import multer from 'multer';
import { upload, list, open } from '../controllers/documentController.js';
import { requireSession, requireProfile, allowRoles } from '../middlewares/auth.js';

const router = Router();
const receive = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
router.use(requireSession, requireProfile);
router.get('/', allowRoles('student', 'supervisor', 'administrator'), list);
router.get('/:id/file', allowRoles('student', 'supervisor', 'administrator'), open);
router.post('/', allowRoles('student'), receive.single('file'), upload);
export default router;
