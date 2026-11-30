import { AttendanceModel } from '../models/AttendanceModel.js';
import { ServiceModel } from '../models/serviceModel.js';

export const attendanceController = {
  async checkIn(req, res) {
    try {
      const { service_id, member_id } = req.body;
      if (!service_id || !member_id) {
        return res.status(400).json({ error: 'service_id and member_id are required' });
      }
      await AttendanceModel.markPresent(service_id, member_id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async exportCsv(req, res) {
    try {
      const { serviceId } = req.params;
      const service = await ServiceModel.findById(serviceId);
      if (!service) return res.status(404).json({ error: 'Service not found' });

      const rows = await AttendanceModel.getExportRows(serviceId);
      const headers = [
        'S/N',
        'Full Name',
        'Phone Number',
        'Gmail',
        'Course',
        'Level',
        'Address',
        'Category',
        'Check-In Time',
      ];
      const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

      const csvLines = [
        headers.join(','),
        ...rows.map((r, idx) =>
          [
            idx + 1,
            escapeCsv(r.full_name),
            escapeCsv(r.phone),
            escapeCsv(r.gmail),
            escapeCsv(r.course),
            escapeCsv(r.level),
            escapeCsv(r.address),
            escapeCsv(r.category),
            escapeCsv(r.check_in_time),
          ].join(',')
        ),
      ];

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="Attendance_${service.service_date}.csv"`);
      res.send(csvLines.join('\n'));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },
};