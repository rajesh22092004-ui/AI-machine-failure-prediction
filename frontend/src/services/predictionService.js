import api from './api';

export const predictionService = {
  async getPredictions(params = {}) {
    const response = await api.get('/predictions', { params });
    return response.data;
  },

  async getPredictionsByWebsite(websiteId) {
    const response = await api.get(`/predictions/${websiteId}`);
    return response.data;
  },

  async triggerAnalysis(websiteId) {
    const response = await api.post(`/predictions/${websiteId}/analyze`);
    return response.data;
  },

  async getModelInfo() {
    // Model info from AI microservice
    try {
      const response = await api.get('/predictions/model-info');
      return response.data;
    } catch {
      return {
        modelVersion: 'v1.0.0-rf',
        modelAlgorithm: 'Random Forest Classifier + Isolation Forest',
      };
    }
  },
};

export default predictionService;
