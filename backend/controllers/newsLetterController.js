import { NewsletterModel } from '../models/newsLetterModel.js';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(text = '') {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildHtmlBody(memberName, rawBody) {
  const firstName = String(memberName || '').trim().split(/\s+/)[0] || 'Friend';
  const paragraphs = String(rawBody || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 12px;line-height:1.6;">${escapeHtml(line)}</p>`)
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;color:#1e293b;max-width:600px;margin:0 auto;padding:16px;">
      <p style="margin:0 0 12px;line-height:1.6;">Hello ${escapeHtml(firstName)},</p>
      ${paragraphs}
    </div>
  `;
}

async function sendSingleBrevoEmail({
  toEmail,
  toName,
  subject,
  htmlContent,
  textContent,
  attachments = [],
}) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || 'Fellowship Secretariat';

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail,
    },
    // Strictly one recipient per call — no CC or BCC
    to: [
      {
        email: toEmail,
        name: toName || toEmail,
      },
    ],
    subject,
    htmlContent,
    textContent,
  };

  if (attachments.length > 0) {
    payload.attachment = attachments;
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }

  return response.json();
}

export const newsletterController = {
  async getHistory(req, res) {
    try {
      const history = await NewsletterModel.findAll();
      res.json(history);
    } catch (err) {
      console.error('getHistory error:', err);
      res.status(500).json({ error: 'Failed to load newsletter history' });
    }
  },

  async sendNewsletter(req, res) {
    try {
      const { subject, body, testEmail, filterGroup = 'all', serviceId = null } = req.body || {};
      if (!subject?.trim() || !body?.trim()) {
        return res.status(400).json({ error: 'Subject and message body are required' });
      }

      if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
        return res.status(500).json({ error: 'Email service is not configured on the server' });
      }

      const files = Array.isArray(req.files) ? req.files : [];
      const totalAttachmentBytes = files.reduce((sum, file) => sum + (file.size || 0), 0);
      if (totalAttachmentBytes > 10 * 1024 * 1024) {
        return res.status(400).json({ error: 'Total attachment size cannot exceed 10MB' });
      }

      const attachments = files.map((file) => ({
        name: file.originalname,
        content: file.buffer.toString('base64'),
      }));

      const cleanSubject = subject.trim();
      const recipients = testEmail?.trim()
        ? [{ full_name: testEmail.trim(), email: testEmail.trim() }]
        : await NewsletterModel.getRecipientEmails({ filterGroup, serviceId });

      if (recipients.length === 0) {
        return res.status(400).json({ error: 'No members with valid email addresses found' });
      }

      let sentCount = 0;
      const failures = [];

      // Send one individual email per member (no CC/BCC) with a brief pause to stay gentle on rate limits
      for (let i = 0; i < recipients.length; i += 1) {
        const member = recipients[i];
        try {
          await sendSingleBrevoEmail({
            toEmail: member.email.trim(),
            toName: member.full_name,
            subject: cleanSubject,
            htmlContent: buildHtmlBody(member.full_name, body),
            textContent: body,
            attachments,
          });
          sentCount += 1;
        } catch (err) {
          console.error(`Newsletter send failure for ${member.email}:`, err.message);
          failures.push({
            email: member.email,
            error: 'Delivery failed',
          });
        }

        if (i < recipients.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 120));
        }
      }

      const log = await NewsletterModel.createLog({
        subject: cleanSubject,
        body,
        recipient_count: sentCount,
      });

      res.status(200).json({
        message: `Sent individually to ${sentCount} of ${recipients.length} recipient(s) without CC/BCC`,
        sent_count: sentCount,
        total_targeted: recipients.length,
        failed_count: failures.length,
        failures,
        newsletter: log,
      });
    } catch (err) {
      console.error('sendNewsletter error:', err);
      res.status(500).json({ error: 'Failed to send newsletter' });
    }
  },
};
