import { AttendanceModel } from '../models/AttendanceModel.js';
import { FollowUpModel } from '../models/followUpModel.js';

export const attendanceController = {
  async getByService(req, res) {
    try {
      const rows = await AttendanceModel.getByService(req.params.serviceId);
      res.json(rows);
    } catch (err) {
      console.error('getByService error:', err);
      res.status(500).json({ error: err.message });
    }
  },

  async checkIn(req, res) {
    try {
      const { service_id, member_id } = req.body;
      if (!service_id || !member_id) {
        return res.status(400).json({ error: 'service_id and member_id are required' });
      }
      const record = await AttendanceModel.checkIn({ service_id, member_id });
      res.status(201).json(record);
    } catch (err) {
      console.error('checkIn error:', err);
      res.status(500).json({ error: err.message });
    }
  },

  async uncheckIn(req, res) {
    try {
      const { service_id, member_id } = req.body;
      if (!service_id || !member_id) {
        return res.status(400).json({ error: 'service_id and member_id are required' });
      }
      await AttendanceModel.removeCheckIn({ service_id, member_id });
      res.json({ success: true });
    } catch (err) {
      console.error('uncheckIn error:', err);
      res.status(500).json({ error: err.message });
    }
  },

  async getAbsentees(req, res) {
    try {
      const limit = Number(req.query.limit) || 4;
      const report = await AttendanceModel.getAbsenteeReport(limit);
      res.json(report);
    } catch (err) {
      console.error('getAbsentees error:', err);
      res.status(500).json({ error: err.message });
    }
  },

  async updateFollowUp(req, res) {
    try {
      const { member_id, status, note } = req.body;
      if (!member_id) {
        return res.status(400).json({ error: 'member_id is required' });
      }
      const updated = await FollowUpModel.upsertNote({ member_id, status, note });
      res.json(updated);
    } catch (err) {
      console.error('updateFollowUp error:', err);
      res.status(500).json({ error: err.message });
    }
  },
};