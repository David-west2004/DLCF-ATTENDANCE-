import React from 'react';
import { Search, UserPlus, CheckCircle2 } from 'lucide-react';

export default function CheckInView({
  searchQuery,
  setSearchQuery,
  filteredMembers,
  onCheckIn,
  onOpenNewModal,
}) {
  const safeMembers = Array.isArray(filteredMembers) ? filteredMembers : [];
  const safeQuery = searchQuery ?? '';

  return (
    <>
      <div className="relative mb-3">
        <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          placeholder="Search your name, phone, or department..."
          value={safeQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      <button
        type="button"
        onClick={() => onOpenNewModal('')}
        className="w-full mb-5 py-3 px-4 bg-blue-950 hover:bg-blue-900 text-white rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition"
      >
        <UserPlus className="w-5 h-5 text-sky-400" />
        New Member / First-Timer? Register Here
      </button>

      <div className="space-y-2.5">
        {safeMembers.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-xl border border-slate-200 p-6">
            <p className="text-slate-600 font-medium mb-2">
              No member found matching "{safeQuery}"
            </p>
            <button
              type="button"
              onClick={() => onOpenNewModal(safeQuery)}
              className="text-blue-700 font-semibold underline"
            >
              + Register "{safeQuery}" as a New Member
            </button>
          </div>
        ) : (
          safeMembers.map((member) => (
            <div
              key={member.id}
              className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">
                  {member.full_name || 'Unnamed'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {member.course || 'N/A'} • {member.level || 'N/A'}
                  {typeof member.total_attendances === 'number' && (
                    <span className="ml-1.5 text-blue-700 font-medium">
                      • {member.total_attendances}{' '}
                      {member.total_attendances === 1 ? 'service' : 'services'}
                    </span>
                  )}
                </p>
              </div>

              {member.is_present ? (
                <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-100 text-blue-800 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Present
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onCheckIn(member.id)}
                  className="shrink-0 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-semibold transition"
                >
                  Tick Present
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
