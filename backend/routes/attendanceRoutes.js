import { Router } from 'express';
import { attendanceController } from '../controllers/attendanceController.js';

const router = Router();
router.get('/service/:serviceId', attendanceController.getByService);
router.get('/export/:serviceId', attendanceController.exportCsv);
router.post('/check-in', attendanceController.checkIn);
router.post('/uncheck-in', attendanceController.uncheckIn);
router.get('/absentees', attendanceController.getAbsentees);
router.post('/follow-up', attendanceController.updateFollowUp);

export default router;
