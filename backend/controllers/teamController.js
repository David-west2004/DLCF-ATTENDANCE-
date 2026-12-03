import { TeamModel } from '../models/teamModel.js';

const VALID_FOLLOWUP_STATUSES = new Set(['pending', 'contacted', 'visited']);

export const teamController = {
  async getDashboard(req, res) {
    try {
      const serviceId = Number(req.params.serviceId);
      if (!Number.isInteger(serviceId) || serviceId <= 0) {
        return res.status(400).json({ error: 'Valid serviceId is required' });
      }
      const data = await TeamModel.getServiceDashboard(serviceId);
      res.json(data);
    } catch (err) {
      console.error('getDashboard error:', err);
      res.status(500).json({ error: 'Failed to load team dashboard' });
    }
  },

  async updateFollowUp(req, res) {
    try {
      const memberId = Number(req.params.memberId);
      const serviceId = Number(req.params.serviceId);
      const { status } = req.body || {};

      if (!Number.isInteger(memberId) || memberId <= 0 || !Number.isInteger(serviceId) || serviceId <= 0) {
        return res.status(400).json({ error: 'Valid memberId and serviceId are required' });
      }
      if (!VALID_FOLLOWUP_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid follow-up status' });
      }

      await TeamModel.updateFollowUpStatus(memberId, serviceId, status);
      res.json({ success: true });
    } catch (err) {
      console.error('updateFollowUp error:', err);
      res.status(500).json({ error: 'Failed to update follow-up status' });
    }
  },

  async getAnalytics(req, res) {
    try {
      const data = await TeamModel.getAnalytics();
      res.json(data);
    } catch (err) {
      console.error('getAnalytics error:', err);
      res.status(500).json({ error: 'Failed to load team analytics' });
    }
  },
};
