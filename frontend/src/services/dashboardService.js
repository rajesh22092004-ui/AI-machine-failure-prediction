import api from './api';

export const dashboardService = {
  async getSummary() {
    const response = await api.get('/dashboard/summary');
    return response.data;
  },

  async getAnalytics(params = {}) {
    const response = await api.get('/dashboard/analytics', { params });
    return response.data;
  },

  async getWebsiteStatus() {
    const response = await api.get('/dashboard/website-status');
    return response.data;
  },
};

export default dashboardService;
