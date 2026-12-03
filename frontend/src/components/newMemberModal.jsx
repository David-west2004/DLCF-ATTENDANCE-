import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function NewMemberModal({ isOpen, initialName, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    gmail: '',
    course: '',
    level: '100L',
    address: '',
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setFormData((prev) => ({ ...prev, full_name: initialName || '' }));
  }, [initialName, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const ok = await onSubmit(formData);
      if (ok !== false) {
        setFormData({ full_name: '', phone: '', gmail: '', course: '', level: '100L', address: '' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">New Member Registration</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Full Name (Surname First)"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="tel"
            required
            placeholder="Phone Number (e.g. 08012345678)"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="email"
            placeholder="Gmail Address (Optional)"
            value={formData.gmail}
            onChange={(e) => setFormData({ ...formData, gmail: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Course / Dept"
              value={formData.course}
              onChange={(e) => setFormData({ ...formData, course: e.target.value })}
              className="col-span-2 p-2.5 border border-slate-300 rounded-lg text-sm"
            />
            <select
              value={formData.level}
              onChange={(e) => setFormData({ ...formData, level: e.target.value })}
              className="p-2.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="100L">100L</option>
              <option value="200L">200L</option>
              <option value="300L">300L</option>
              <option value="400L">400L</option>
              <option value="500L">500L</option>
              <option value="Graduate">Graduate</option>
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Hostel / Street Address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-xl mt-2 transition"
          >
            {submitting ? 'Saving...' : 'Save & Mark Present'}
          </button>
        </form>
      </div>
    </div>
  );
}