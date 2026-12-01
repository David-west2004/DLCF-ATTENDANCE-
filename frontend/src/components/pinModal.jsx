import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';

export default function PinModal({ isOpen, error, onClose, onVerify }) {
  const [pin, setPin] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onVerify(pin);
    setPin('');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white w-full max-w-xs rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-700" />
            Team Leaders Access
          </h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-3">
          Enter the PIN for Ushering, Evangelism, Follow-Up, or Secretariat access.
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            autoFocus
            required
            placeholder="Enter PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-full p-2.5 text-center tracking-widest text-lg font-bold border border-slate-300 rounded-lg"
          />
          {error && <p className="text-xs text-rose-600 text-center">{error}</p>}
          <button
            type="submit"
            className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl transition"
          >
            Unlock Dashboard
          </button>
        </form>
      </div>
    </div>
  );
}