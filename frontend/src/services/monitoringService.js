import api from './api';

export const monitoringService = {
  async getLiveStatus(websiteId) {
    const response = await api.get(`/monitor/${websiteId}`);
    return response.data;
  },

  async triggerCheck(websiteId) {
    const response = await api.post(`/monitor/${websiteId}/check`);
    return response.data;
  },

  async pauseMonitoring(websiteId) {
    const response = await api.patch(`/monitor/${websiteId}/pause`);
    return response.data;
  },

  async resumeMonitoring(websiteId) {
    const response = await api.patch(`/monitor/${websiteId}/resume`);
    return response.data;
  },
};

export default monitoringService;
