import { Router } from 'express';
import multer from 'multer';
import { newsletterController } from '../controllers/newsLetterController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 5,
  },
});

const handleAttachmentUpload = (req, res, next) => {
  upload.array('attachments', 5)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Each attachment must be 10MB or smaller' });
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ error: 'You can attach up to 5 files maximum' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) {
      return res.status(400).json({ error: 'Failed to process uploaded attachments' });
    }
    return next();
  });
};

const router = Router();
router.get('/', newsletterController.getHistory);
router.post('/send', handleAttachmentUpload, newsletterController.sendNewsletter);

export default router;