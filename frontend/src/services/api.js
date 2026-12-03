import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const client = axios.create({ baseURL: API_BASE });

export const api = {
  getTodayService: () => client.get('/services/today').then((r) => r.data),
  getAllServices: () => client.get('/services').then((r) => r.data),
  createService: (payload) => client.post('/services', payload).then((r) => r.data),
  getMembers: (serviceId) => client.get('/members', { params: { serviceId } }).then((r) => r.data),
  checkInMember: (service_id, member_id) =>
    client.post('/attendance/check-in', { service_id, member_id }).then((r) => r.data),
  registerNewcomer: (payload) => client.post('/members/newcomer', payload).then((r) => r.data),
  verifyPin: (pin) => client.post('/teams/verify-pin', { pin }).then((r) => r.data),
  getTeamDashboard: (serviceId) => client.get(`/teams/dashboard/${serviceId}`).then((r) => r.data),
  getTeamAnalytics: () => client.get('/teams/analytics').then((r) => r.data),
  updateFollowUp: (memberId, serviceId, status) =>
    client.patch(`/teams/followup/${memberId}/${serviceId}`, { status }).then((r) => r.data),
  sendNewsletter: (formData) => client.post('/newsletter/send', formData).then((r) => r.data),
  getExportCsvUrl: (serviceId) => `${API_BASE}/attendance/export/${serviceId}`,
};