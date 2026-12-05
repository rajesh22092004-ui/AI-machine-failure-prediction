import api from './api';

export const logService = {
  async getLogs(params = {}) {
    const response = await api.get('/logs', { params });
    return response.data;
  },

  async getLogsByWebsite(websiteId, params = {}) {
    const response = await api.get(`/logs/${websiteId}`, { params });
    return response.data;
  },

  async getLogHistory(websiteId, params = {}) {
    const response = await api.get(`/logs/${websiteId}/history`, { params });
    return response.data;
  },
};

export default logService;
