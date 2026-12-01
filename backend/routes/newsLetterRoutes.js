import { Router } from 'express';
import { newsletterController } from '../controllers/newsLetterController.js';

const router = Router();
router.get('/', newsletterController.getHistory);
router.post('/send', newsletterController.sendNewsletter);

export default router;