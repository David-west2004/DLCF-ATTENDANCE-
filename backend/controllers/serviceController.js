import { ServiceModel } from '../models/serviceModel.js';

export const serviceController = {
  async getTodayService(req, res) {
    try {
      const service = await ServiceModel.findOrCreateToday();
      res.json(service);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async getAllServices(req, res) {
    try {
      const services = await ServiceModel.findAllWithCounts();
      res.json(services);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
};