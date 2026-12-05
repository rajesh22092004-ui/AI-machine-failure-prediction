import api from './api';

export const websiteService = {
  async getWebsites(params = {}) {
    const response = await api.get('/websites', { params });
    return response.data;
  },

  async getWebsite(id) {
    const response = await api.get(`/websites/${id}`);
    return response.data;
  },

  async createWebsite(data) {
    const response = await api.post('/websites', data);
    return response.data;
  },

  async updateWebsite(id, data) {
    const response = await api.put(`/websites/${id}`, data);
    return response.data;
  },

  async deleteWebsite(id) {
    const response = await api.delete(`/websites/${id}`);
    return response.data;
  },
};

export default websiteService;
