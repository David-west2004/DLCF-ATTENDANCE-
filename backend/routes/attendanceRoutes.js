import { Router } from 'express';
import { attendanceController } from '../controllers/attendanceController.js';

const router = Router();
router.post('/checkin', attendanceController.checkIn);
router.get('/export/:serviceId', attendanceController.exportCsv);

export default router;