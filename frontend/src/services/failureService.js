import api from './api';

export const failureService = {
  async getFailures(params = {}) {
    const response = await api.get('/failures', { params });
    return response.data;
  },

  async getFailuresByWebsite(websiteId) {
    const response = await api.get(`/failures/${websiteId}`);
    return response.data;
  },

  async getFailureHistory(websiteId) {
    const response = await api.get(`/failures/${websiteId}/history`);
    return response.data;
  },
};

export default failureService;
