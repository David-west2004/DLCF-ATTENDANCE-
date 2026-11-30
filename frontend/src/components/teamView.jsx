import React from 'react';
import { Calendar, Download, Lock, Users, PhoneCall } from 'lucide-react';

export default function TeamsView({
  servicesList,
  selectedServiceId,
  onSelectService,
  dashboard,
  onExportCsv,
  onLockView,
  onCycleFollowUp,
}) {
  return (
    <div className="space-y-6">
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-700" />
            Select Service Date
          </label>
          <select
            value={selectedServiceId || ''}
            onChange={(e) => onSelectService(Number(e.target.value))}
            className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {servicesList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.service_date} — {s.title} ({s.attendance_count} present)
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition"
          >
            <Download className="w-4 h-4" />
            Export Selected CSV
          </button>

          <button
            onClick={onLockView}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
          >
            <Lock className="w-3.5 h-3.5" />
            Lock View
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-2xl font-bold text-emerald-700">{dashboard.totalPresent}</p>
          <p className="text-xs text-slate-500">Present</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-2xl font-bold text-blue-600">{dashboard.firstTimers.length}</p>
          <p className="text-xs text-slate-500">First-Timers</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
          <p className="text-2xl font-bold text-rose-600">{dashboard.absentees.length}</p>
          <p className="text-xs text-slate-500">Absentees</p>
        </div>
      </div>

      <section>
        <h2 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-600" />
          First-Timers (Evangelism & Follow-Up)
        </h2>
        <div className="space-y-2">
          {dashboard.firstTimers.length === 0 ? (
            <p className="text-sm text-slate-500 bg-white p-4 rounded-xl border">
              No first-timers recorded for this service.
            </p>
          ) : (
            dashboard.firstTimers.map((ft) => (
              <div
                key={ft.id}
                className="bg-white p-3.5 rounded-xl border border-slate-200 flex justify-between items-center gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{ft.full_name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {ft.course} ({ft.level}) • {ft.address}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onCycleFollowUp(ft.id, ft.followup_status)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize ${
                      ft.followup_status === 'visited'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ft.followup_status === 'contacted'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {ft.followup_status}
                  </button>
                  <a
                    href={`tel:${ft.phone}`}
                    className="p-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                  >
                    <PhoneCall className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section>
        <h2 className="font-bold text-slate-800 mb-2">Absentees (Follow-Up List)</h2>
        <div className="space-y-2">
          {dashboard.absentees.map((ab) => (
            <div
              key={ab.id}
              className="bg-white p-3 rounded-xl border border-slate-200 flex justify-between items-center"
            >
              <div>
                <p className="font-medium text-sm">{ab.full_name}</p>
                <p className="text-xs text-slate-500">
                  {ab.phone} • {ab.address}
                </p>
              </div>
              <a
                href={`tel:${ab.phone}`}
                className="text-xs font-semibold text-emerald-700 px-3 py-1.5 bg-emerald-50 rounded-lg"
              >
                Call
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}