import { Router } from 'express';
import multer from 'multer';
import { upload, listOwn } from '../controllers/documentController.js';
import { requireSession, requireProfile, allowRoles } from '../middlewares/auth.js';

const router = Router();
const receive = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
router.get('/', requireSession, requireProfile, allowRoles('student'), listOwn);
router.post('/', requireSession, requireProfile, allowRoles('student'), receive.single('file'), upload);
export default router;
