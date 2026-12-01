import { MemberModel } from '../models/MemberModel.js';
import { normalizePhone } from '../utils/phoneHelper.js';

export const memberController = {
  async listMembers(req, res) {
    try {
      const members = await MemberModel.getAllWithPresence(req.query.serviceId);
      res.json(members);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async registerNewcomer(req, res) {
    try {
      const { full_name, phone, gmail, course, level, address, service_id } = req.body;
      const cleanPhone = normalizePhone(phone);
      const cleanGmail = gmail ? gmail.trim().toLowerCase() : null;

      if (!full_name?.trim() || !cleanPhone || !course?.trim() || !level?.trim() || !address?.trim() || !service_id) {
        return res.status(400).json({ error: 'All required fields must be filled' });
      }

      const result = await MemberModel.registerNewcomerAndCheckIn({
        full_name: full_name.trim(),
        phone: cleanPhone,
        gmail: cleanGmail,
        course: course.trim(),
        level: level.trim(),
        address: address.trim(),
        service_id,
      });

      res.status(201).json({ success: true, ...result });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async importMembers(req, res) {
    try {
      const { members } = req.body;
      if (!Array.isArray(members) || members.length === 0) {
        return res.status(400).json({ error: 'Provide a non-empty members array' });
      }

      const cleaned = members
        .map((m) => {
          const phone = normalizePhone(m.phone);
          return {
            full_name: (m.full_name || '').trim(),
            phone,
            gmail: m.gmail ? m.gmail.trim().toLowerCase() : null,
            course: (m.course || 'N/A').trim(),
            level: (m.level || 'N/A').trim(),
            address: (m.address || 'N/A').trim(),
          };
        })
        .filter((m) => m.full_name && m.phone);

      if (cleaned.length === 0) {
        return res.status(400).json({ error: 'No valid members with both full name and phone found' });
      }

      const stats = await MemberModel.bulkUpsert(cleaned);
      res.json({ success: true, ...stats });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
};