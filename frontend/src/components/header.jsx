import React from 'react';
import { Lock } from 'lucide-react';

export default function Header({ serviceTitle, activeTab, isTeamsUnlocked, onSwitchTab }) {
  return (
    <header className="bg-blue-800 text-white px-4 py-3.5 shadow-md sticky top-0 z-10">
      <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-white p-1 shrink-0 flex items-center justify-center shadow-xs overflow-hidden">
            <img
              src="/dlcf.png"
              alt="DLCF Logo"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight truncate">
              Fellowship Check-In
            </h1>
            <p className="text-xs text-blue-200 truncate">{serviceTitle || 'Loading service...'}</p>
          </div>
        </div>

        <div className="flex bg-blue-900/80 rounded-lg p-1 text-xs font-medium shrink-0">
          <button
            type="button"
            onClick={() => onSwitchTab('usher')}
            className={`px-3 py-1.5 rounded-md transition ${
              activeTab === 'usher' ? 'bg-white text-blue-900 font-semibold' : 'text-blue-100'
            }`}
          >
            Check-In
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('teams')}
            className={`px-3 py-1.5 rounded-md transition flex items-center gap-1 ${
              activeTab === 'teams' ? 'bg-white text-blue-900 font-semibold' : 'text-blue-100'
            }`}
          >
            {!isTeamsUnlocked && <Lock className="w-3 h-3" />}
            Teams View
          </button>
        </div>
      </div>
    </header>
  );
}