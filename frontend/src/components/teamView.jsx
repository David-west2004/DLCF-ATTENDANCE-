import React, { useState } from 'react';
import { Calendar, Download, Lock, Users, PhoneCall, AlertTriangle, PlusCircle } from 'lucide-react';
import NewsletterCard from './newsLetterCard';

export default function TeamsView({
  servicesList,
  selectedServiceId,
  onSelectService,
  onCreateService,
  dashboard,
  dashboardError,
  onExportCsv,
  onLockView,
  onCycleFollowUp,
  onSendNewsletter,
}) {
  const [onlyFrequentAbsentees, setOnlyFrequentAbsentees] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [creatingService, setCreatingService] = useState(false);
  const [serviceError, setServiceError] = useState('');

  const safeServices = Array.isArray(servicesList) ? servicesList : [];
  const firstTimers = Array.isArray(dashboard?.firstTimers) ? dashboard.firstTimers : [];
  const absentees = Array.isArray(dashboard?.absentees) ? dashboard.absentees : [];

  const visibleAbsentees = onlyFrequentAbsentees
    ? absentees.filter((ab) => Boolean(ab?.is_frequent_absentee))
    : absentees;

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreatingService(true);
    setServiceError('');
    try {
      await onCreateService({ title: newTitle.trim(), service_date: newDate });
      setNewTitle('');
    } catch (err) {
      setServiceError(err?.response?.data?.error || 'Could not save service.');
    } finally {
      setCreatingService(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create / Name Custom Service */}
      <form
        onSubmit={handleServiceSubmit}
        className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5"
      >
        <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <PlusCircle className="w-3.5 h-3.5 text-blue-700" />
          Create or Switch Service Name
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            required
            placeholder="e.g. Midweek Service, Vigil"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="sm:col-span-2 p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            type="date"
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <button
          type="submit"
          disabled={creatingService}
          className="w-full py-2 bg-blue-950 hover:bg-blue-900 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition"
        >
          {creatingService ? 'Saving...' : 'Save & Set as Active Service'}
        </button>
        {serviceError && <p className="text-xs text-rose-600 font-medium">{serviceError}</p>}
      </form>

      {dashboardError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-3.5 py-2.5 rounded-xl">
          {dashboardError}
        </div>
      )}

      {/* Service Selector & Actions */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-700" />
            Select Service Date
          </label>
          <select
            value={selectedServiceId || ''}
            onChange={(e) => onSelectService(Number(e.target.value))}
            className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {safeServices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.service_date} — {s.title} ({s.attendance_count ?? 0} present)
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            disabled={!selectedServiceId}
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition"
          >
            <Download className="w-4 h-4" />
            Export Selected CSV
          </button>

          <button
            type="button"
            onClick={onLockView}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock View
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-2xl font-bold text-blue-700">{dashboard?.totalPresent ?? 0}</p>
          <p className="text-xs text-slate-500">Present</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-2xl font-bold text-sky-600">{firstTimers.length}</p>
          <p className="text-xs text-slate-500">First-Timers</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-2xl font-bold text-amber-600">{dashboard?.frequentAbsenteeCount ?? 0}</p>
          <p className="text-xs text-slate-500">Frequent Absentees</p>
        </div>
      </div>

      {/* First-Timers Section */}
      <section>
        <h2 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-700" />
          First-Timers (Evangelism & Follow-Up)
        </h2>
        <div className="space-y-2">
          {firstTimers.length === 0 ? (
            <p className="text-sm text-slate-500 bg-white p-4 rounded-xl border">
              No first-timers recorded for this service.
            </p>
          ) : (
            firstTimers.map((ft) => {
              const status = ft.followup_status || 'pending';
              return (
                <div
                  key={ft.id}
                  className="bg-white p-3.5 rounded-xl border border-slate-200 flex justify-between items-center gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{ft.full_name || 'Unnamed'}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {ft.course || 'N/A'} ({ft.level || 'N/A'}) • {ft.address || 'N/A'} •{' '}
                      {ft.total_attendances ?? 0} attended
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCycleFollowUp(ft.id, status)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize ${
                        status === 'visited'
                          ? 'bg-blue-100 text-blue-800'
                          : status === 'contacted'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {status}
                    </button>
                    {ft.phone && (
                      <a
                        href={`tel:${ft.phone}`}
                        className="p-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                      >
                        <PhoneCall className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Absentees & Frequent Absentee Filter */}
      <section>
        <div className="flex items-center justify-between mb-2 gap-2">
          <h2 className="font-bold text-slate-800">
            Absentees ({visibleAbsentees.length})
          </h2>
          <button
            type="button"
            onClick={() => setOnlyFrequentAbsentees((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
              onlyFrequentAbsentees
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            {onlyFrequentAbsentees ? 'Showing Frequent Only' : 'Filter Frequent'}
          </button>
        </div>

        <div className="space-y-2">
          {visibleAbsentees.length === 0 ? (
            <p className="text-sm text-slate-500 bg-white p-4 rounded-xl border">
              No matching absentees for this selection.
            </p>
          ) : (
            visibleAbsentees.map((ab) => (
              <div
                key={ab.id}
                className={`bg-white p-3 rounded-xl border flex justify-between items-center gap-2 ${
                  ab.is_frequent_absentee ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-medium text-sm truncate">{ab.full_name || 'Unnamed'}</p>
                    {ab.is_frequent_absentee && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3" />
                        Frequent Absentee
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {ab.phone || 'No phone'} • {ab.address || 'N/A'} • Total attended:{' '}
                    {ab.total_attendances ?? 0}
                    {ab.last_attended_date
                      ? ` (Last: ${ab.last_attended_date})`
                      : ' (Never attended)'}
                  </p>
                </div>
                {ab.phone && (
                  <a
                    href={`tel:${ab.phone}`}
                    className="shrink-0 text-xs font-semibold text-blue-700 px-3 py-1.5 bg-blue-50 rounded-lg hover:bg-blue-100"
                  >
                    Call
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Gmail Newsletter Section */}
      <NewsletterCard selectedServiceId={selectedServiceId} onSendNewsletter={onSendNewsletter} />
    </div>
  );
}