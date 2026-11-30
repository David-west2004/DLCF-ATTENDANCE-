import { Router } from 'express';
import { memberController } from '../controllers/memberController.js';

const router = Router();
router.get('/', memberController.listMembers);
router.post('/newcomer', memberController.registerNewcomer);
router.post('/import', memberController.importMembers);

export default router;