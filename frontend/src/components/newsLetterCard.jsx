import React, { useState, useRef } from 'react';
import { Mail, Send, Paperclip, X } from 'lucide-react';

const MAX_FILES = 5;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024;

export default function NewsletterCard({ selectedServiceId, onSendNewsletter }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    setErrorMsg('');
    const next = [...attachments];

    for (const file of picked) {
      if (next.length >= MAX_FILES) {
        setErrorMsg(`You can attach up to ${MAX_FILES} files maximum.`);
        break;
      }
      const currentBytes = next.reduce((sum, f) => sum + f.size, 0);
      if (currentBytes + file.size > MAX_TOTAL_BYTES) {
        setErrorMsg('Total attachment size cannot exceed 10MB.');
        break;
      }
      next.push(file);
    }

    setAttachments(next);
  };

  const handleRemoveFile = (indexToRemove) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      const formData = new FormData();
      formData.append('subject', subject);
      formData.append('body', body);
      formData.append('filterGroup', filterGroup);
      if (selectedServiceId !== null && selectedServiceId !== undefined) {
        formData.append('serviceId', String(selectedServiceId));
      }
      attachments.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await onSendNewsletter(formData);
      setStatusMsg(res?.message || 'Newsletter sent!');
      setSubject('');
      setBody('');
      setAttachments([]);
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || err?.message || 'Failed to send newsletter.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
      <h2 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
        <Mail className="w-4 h-4 text-blue-700" />
        Send Gmail Newsletter
      </h2>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <select
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value)}
          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">All Members with Gmail</option>
          <option value="first_timers">First-Timers (Selected Service)</option>
          <option value="absentees">Absentees (Selected Service)</option>
        </select>

        <input
          type="text"
          required
          placeholder="Newsletter Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <textarea
          rows={4}
          required
          placeholder="Write fellowship announcements, prayer points, or service updates..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || attachments.length >= MAX_FILES}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition"
            >
              <Paperclip className="w-3.5 h-3.5 text-blue-700" />
              Attach Image / File
            </button>
            <span className="text-[11px] text-slate-500">
              {attachments.length}/{MAX_FILES} files • Max 10MB total
            </span>
          </div>

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {attachments.map((file, idx) => (
                <span
                  key={`${file.name}-${file.size}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-full text-xs text-slate-700"
                >
                  <span className="max-w-[160px] truncate font-medium">{file.name}</span>
                  <span className="text-[11px] text-slate-500">
                    ({Math.max(1, Math.round(file.size / 1024))} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    aria-label={`Remove ${file.name}`}
                    className="text-slate-400 hover:text-slate-700 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition"
        >
          <Send className="w-3.5 h-3.5" />
          {sending ? 'Sending...' : 'Send Newsletter via Gmail'}
        </button>

        {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}
        {statusMsg && <p className="text-xs font-medium text-blue-800">{statusMsg}</p>}
      </form>
    </section>
  );
}