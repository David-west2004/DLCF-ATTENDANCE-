import React, { useState } from 'react';
import { Mail, Send } from 'lucide-react';

export default function NewsletterCard({ selectedServiceId, onSendNewsletter }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setStatusMsg('');
    try {
      const res = await onSendNewsletter({
        subject,
        body,
        filterGroup,
        serviceId: selectedServiceId,
      });
      setStatusMsg(res?.message || 'Newsletter sent!');
      setSubject('');
      setBody('');
    } catch (err) {
      setStatusMsg(err?.response?.data?.error || err?.message || 'Failed to send newsletter.');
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
          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <button
          type="submit"
          disabled={sending}
          className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition"
        >
          <Send className="w-3.5 h-3.5" />
          {sending ? 'Sending...' : 'Send Newsletter via Gmail'}
        </button>

        {statusMsg && <p className="text-xs font-medium text-blue-800">{statusMsg}</p>}
      </form>
    </section>
  );
}