import { Router } from 'express';
import { teamController } from '../controllers/teamController.js';
import { verifyTeamPin } from '../middleware/pinAuth.js';

const router = Router();
router.post('/verify-pin', verifyTeamPin);
router.get('/analytics', teamController.getAnalytics);
router.get('/dashboard/:serviceId', teamController.getDashboard);
router.patch('/followup/:memberId/:serviceId', teamController.updateFollowUp);

export default router;