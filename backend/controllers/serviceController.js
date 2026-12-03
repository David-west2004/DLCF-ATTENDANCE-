import { ServiceModel } from '../models/serviceModel.js';

export const serviceController = {
  async getTodayService(req, res) {
    try {
      const service = await ServiceModel.findOrCreateToday();
      res.json(service);
    } catch (err) {
      console.error('getTodayService error:', err);
      res.status(500).json({ error: 'Failed to load today service' });
    }
  },

  async getAllServices(req, res) {
    try {
      const services = await ServiceModel.findAllWithCounts();
      res.json(services);
    } catch (err) {
      console.error('getAllServices error:', err);
      res.status(500).json({ error: 'Failed to load services' });
    }
  },

  async createService(req, res) {
    try {
      const { title, service_date } = req.body || {};
      if (!title || !String(title).trim()) {
        return res.status(400).json({ error: 'Service name is required' });
      }
      if (service_date && !/^\d{4}-\d{2}-\d{2}$/.test(String(service_date))) {
        return res.status(400).json({ error: 'Invalid service_date format (expected YYYY-MM-DD)' });
      }
      const service = await ServiceModel.createCustomService({
        title: String(title),
        service_date,
      });
      res.status(201).json(service);
    } catch (err) {
      console.error('createService error:', err);
      res.status(500).json({ error: 'Failed to create service' });
    }
  },
};
