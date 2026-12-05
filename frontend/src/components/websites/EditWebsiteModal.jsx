import React, { useState, useEffect } from 'react';
import { X, Globe, Save } from 'lucide-react';
import websiteService from '../../services/websiteService';
import toast from 'react-hot-toast';

const EditWebsiteModal = ({ isOpen, onClose, website, onWebsiteUpdated }) => {
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    description: '',
    monitoringInterval: 60,
    isActive: true,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (website) {
      setFormData({
        name: website.name || '',
        url: website.url || '',
        description: website.description || '',
        monitoringInterval: website.monitoringInterval || 60,
        isActive: website.isActive ?? true,
      });
    }
  }, [website]);

  if (!isOpen || !website) return null;

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.url.trim()) {
      toast.error('Website Name and URL are required');
      return;
    }

    try {
      setLoading(true);
      const res = await websiteService.updateWebsite(website._id, formData);
      toast.success(res.message || 'Website updated successfully');
      onWebsiteUpdated(res.website);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update website');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl shadow-black/60">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Edit Monitored Website</h2>
              <p className="text-xs text-slate-400">Update configuration, frequency and status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Website Name *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-4 py-2.5 bg-slate-950/60 border border-slate-700/80 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Website URL *
            </label>
            <input
              type="text"
              name="url"
              value={formData.url}
              onChange={handleChange}
              required
              className="w-full px-4 py-2.5 bg-slate-950/60 border border-slate-700/80 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Monitoring Frequency
            </label>
            <select
              name="monitoringInterval"
              value={formData.monitoringInterval}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-slate-950/70 border border-slate-700/80 rounded-xl text-slate-100 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
            >
              <option value={60} className="bg-slate-900 text-slate-100 py-1.5">Every 1 minute</option>
              <option value={120} className="bg-slate-900 text-slate-100 py-1.5">Every 2 minutes</option>
              <option value={300} className="bg-slate-900 text-slate-100 py-1.5">Every 5 minutes</option>
              <option value={600} className="bg-slate-900 text-slate-100 py-1.5">Every 10 minutes</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-slate-950/60 border border-slate-700/80 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-950/40 border border-slate-800 rounded-xl">
            <input
              type="checkbox"
              id="isActive"
              name="isActive"
              checked={formData.isActive}
              onChange={handleChange}
              className="w-4 h-4 text-indigo-600 rounded bg-slate-900 border-slate-700 focus:ring-indigo-500"
            />
            <label htmlFor="isActive" className="text-xs text-slate-300 cursor-pointer">
              Monitoring Active (Uncheck to pause automatic health checks)
            </label>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditWebsiteModal;
