import { Router } from 'express';
import { serviceController } from '../controllers/serviceController.js';

const router = Router();
router.get('/today', serviceController.getTodayService);
router.get('/', serviceController.getAllServices);
router.post('/', serviceController.createService);

export default router;