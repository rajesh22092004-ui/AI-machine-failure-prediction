import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import websiteService from '../../services/websiteService';
import toast from 'react-hot-toast';

const DeleteConfirmModal = ({ isOpen, onClose, website, onWebsiteDeleted }) => {
  const [loading, setLoading] = useState(false);

  if (!isOpen || !website) return null;

  const handleDelete = async () => {
    try {
      setLoading(true);
      const res = await websiteService.deleteWebsite(website._id);
      toast.success(res.message || 'Website deleted successfully');
      onWebsiteDeleted(website._id);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete website');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl shadow-black/60">
        <div className="p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-white">Delete Monitored Website?</h2>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Are you sure you want to delete <span className="text-white font-semibold">{website.name}</span> (<span className="text-indigo-400">{website.url}</span>)? All associated monitoring logs, downtime incidents, and AI prediction history will be permanently removed.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-600/30 flex items-center gap-1.5 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>Yes, Delete Website</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;
