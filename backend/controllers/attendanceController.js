import { AttendanceModel } from '../models/attendanceModel.js';
import { FollowUpModel } from '../models/followUpModel.js';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export const attendanceController = {
  async getByService(req, res) {
    try {
      const serviceId = Number(req.params.serviceId);
      if (!Number.isInteger(serviceId) || serviceId <= 0) {
        return res.status(400).json({ error: 'Valid serviceId is required' });
      }
      const rows = await AttendanceModel.getByService(serviceId);
      res.json(rows);
    } catch (err) {
      console.error('getByService error:', err);
      res.status(500).json({ error: 'Failed to load service attendance' });
    }
  },

  async checkIn(req, res) {
    try {
      const { service_id, member_id } = req.body || {};
      const serviceId = Number(service_id);
      const memberId = Number(member_id);
      if (!Number.isInteger(serviceId) || serviceId <= 0 || !Number.isInteger(memberId) || memberId <= 0) {
        return res.status(400).json({ error: 'Valid service_id and member_id are required' });
      }
      const record = await AttendanceModel.checkIn({ service_id: serviceId, member_id: memberId });
      res.status(201).json(record);
    } catch (err) {
      console.error('checkIn error:', err);
      res.status(500).json({ error: 'Failed to record check-in' });
    }
  },

  async uncheckIn(req, res) {
    try {
      const { service_id, member_id } = req.body || {};
      const serviceId = Number(service_id);
      const memberId = Number(member_id);
      if (!Number.isInteger(serviceId) || serviceId <= 0 || !Number.isInteger(memberId) || memberId <= 0) {
        return res.status(400).json({ error: 'Valid service_id and member_id are required' });
      }
      await AttendanceModel.removeCheckIn({ service_id: serviceId, member_id: memberId });
      res.json({ success: true });
    } catch (err) {
      console.error('uncheckIn error:', err);
      res.status(500).json({ error: 'Failed to remove check-in' });
    }
  },

  async getAbsentees(req, res) {
    try {
      const limit = Number(req.query.limit) || 4;
      const report = await AttendanceModel.getAbsenteeReport(limit);
      res.json(report);
    } catch (err) {
      console.error('getAbsentees error:', err);
      res.status(500).json({ error: 'Failed to load absentees report' });
    }
  },

  async updateFollowUp(req, res) {
    try {
      const { member_id, service_id, status, note } = req.body || {};
      const memberId = Number(member_id);
      if (!Number.isInteger(memberId) || memberId <= 0) {
        return res.status(400).json({ error: 'Valid member_id is required' });
      }
      const updated = await FollowUpModel.upsertNote({
        member_id: memberId,
        service_id: service_id ? Number(service_id) : null,
        status,
        note,
      });
      res.json(updated);
    } catch (err) {
      console.error('updateFollowUp error:', err);
      res.status(500).json({ error: 'Failed to update follow-up note' });
    }
  },

  async exportCsv(req, res) {
    try {
      const serviceId = Number(req.params.serviceId);
      if (!Number.isInteger(serviceId) || serviceId <= 0) {
        return res.status(400).json({ error: 'Valid serviceId is required' });
      }

      const rows = await AttendanceModel.getExportRows(serviceId);
      const headers = ['Full Name', 'Phone', 'Gmail', 'Course', 'Level', 'Address', 'Category', 'Check-In Time'];
      const lines = [
        headers.map(escapeCsvCell).join(','),
        ...rows.map((r) =>
          [
            r.full_name,
            r.phone,
            r.gmail,
            r.course,
            r.level,
            r.address,
            r.category,
            r.check_in_time,
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="attendance-service-${serviceId}.csv"`);
      res.status(200).send(lines.join('\r\n'));
    } catch (err) {
      console.error('exportCsv error:', err);
      res.status(500).json({ error: 'Failed to export CSV' });
    }
  },
};
