import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Loader2, Send } from 'lucide-react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function RaiseComplaint() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [block, setBlock] = useState('A');
  const [roomNo, setRoomNo] = useState('');
  const [dateOfOccurrence, setDateOfOccurrence] = useState(new Date().toISOString().slice(0, 10));
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/categories').then((res) => {
      setCategories(res.data.categories);
      if (res.data.categories.length > 0) {
        setCategoryId(String(res.data.categories[0].id));
      }
    });
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return addToast('Image must be under 5 MB', 'error');
    }
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhoto(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (description.trim().length < 10) {
      return addToast('Description must be at least 10 characters', 'error');
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category_id', categoryId);
      formData.append('priority', priority);
      formData.append('description', description.trim());
      formData.append('block', block);
      formData.append('room_no', roomNo.trim());
      formData.append('date_of_occurrence', dateOfOccurrence);
      if (photo) formData.append('photo', photo);

      const res = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      addToast(`Complaint ${res.data.complaint.complaint_code} registered!`, 'success');
      navigate('/student/complaints');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to register complaint', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Layout
      title="Raise Complaint"
      breadcrumbs={[{ label: 'Dashboard', to: '/student' }, { label: 'Raise Complaint' }]}
    >
      <div className="max-w-3xl mx-auto surface-card rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[var(--text-strong)] mb-1">Register a New Complaint</h2>
        <p className="text-xs text-[var(--text-muted)] mb-6">
          Your complaint will be reviewed and assigned by the Warden / Deputy Warden.
        </p>

        {/* Read-only Student Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border)] mb-6 text-xs">
          <div>
            <span className="text-[var(--text-muted)] block">Student Name</span>
            <span className="font-bold text-[var(--text-strong)]">{user?.name}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Roll Number</span>
            <span className="font-bold text-[var(--text-strong)]">{user?.username}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">PLF Number</span>
            <span className="font-bold text-[var(--primary-600)]">{user?.plf_number}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
                Priority *
              </label>
              <select
                required
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
                Block *
              </label>
              <select
                required
                value={block}
                onChange={(e) => setBlock(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
              >
                <option value="A">Block A</option>
                <option value="B">Block B</option>
                <option value="C">Block C</option>
                <option value="D">Block D</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
                Room / Location *
              </label>
              <input
                type="text"
                required
                value={roomNo}
                onChange={(e) => setRoomNo(e.target.value)}
                placeholder="e.g. A-204 or Bathroom - Floor 2"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
                Date of Occurrence *
              </label>
              <input
                type="date"
                required
                max={today}
                value={dateOfOccurrence}
                onChange={(e) => setDateOfOccurrence(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
              Description * <span className="text-[var(--text-muted)] font-normal">(min 10 characters)</span>
            </label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue clearly..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
              Photo (Optional, JPG/PNG/WEBP, max 5 MB)
            </label>
            {!preview ? (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[var(--border)] rounded-xl p-6 cursor-pointer hover:bg-[var(--bg-subtle)]/50 transition">
                <Upload className="w-6 h-6 text-[var(--primary-600)] mb-2" />
                <span className="text-xs font-medium text-[var(--text-body)]">Click to upload photo</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
              </label>
            ) : (
              <div className="relative inline-block">
                <img src={preview} alt="Preview" className="h-36 rounded-xl border border-[var(--border)] object-cover" />
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute -top-2 -right-2 p-1 rounded-full bg-red-600 text-white shadow"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/student')}
              className="px-5 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold text-[var(--text-body)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-800 text-white text-sm font-semibold shadow-md hover:opacity-95 transition flex items-center gap-2 disabled:opacity-70"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Submit Complaint
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
