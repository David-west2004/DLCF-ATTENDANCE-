import { TeamModel } from '../models/TeamModel.js';

export const teamController = {
  async getDashboard(req, res) {
    try {
      const data = await TeamModel.getServiceDashboard(req.params.serviceId);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async updateFollowUp(req, res) {
    try {
      const { memberId, serviceId } = req.params;
      const { status } = req.body;
      await TeamModel.updateFollowUpStatus(memberId, serviceId, status);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
};