import React from 'react';
import { Lock } from 'lucide-react';

export default function Header({ serviceTitle, activeTab, isTeamsUnlocked, onSwitchTab }) {
  return (
    <header className="bg-emerald-700 text-white px-4 py-4 shadow-sm sticky top-0 z-10">
      <div className="max-w-xl mx-auto flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Fellowship Check-In</h1>
          <p className="text-xs text-emerald-100">{serviceTitle}</p>
        </div>
        <div className="flex bg-emerald-800 rounded-lg p-1 text-xs font-medium">
          <button
            onClick={() => onSwitchTab('usher')}
            className={`px-3 py-1.5 rounded-md transition ${
              activeTab === 'usher' ? 'bg-white text-emerald-800' : 'text-emerald-100'
            }`}
          >
            Check-In
          </button>
          <button
            onClick={() => onSwitchTab('teams')}
            className={`px-3 py-1.5 rounded-md transition flex items-center gap-1 ${
              activeTab === 'teams' ? 'bg-white text-emerald-800' : 'text-emerald-100'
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