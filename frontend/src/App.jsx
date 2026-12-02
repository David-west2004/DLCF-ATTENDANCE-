import React, { useState, useEffect, useMemo } from 'react';
import { WifiOff } from 'lucide-react';
import { api } from './services/api';
import Header from './components/header';
import CheckInView from './components/checkInView';
import TeamsView from './components/teamView';
import NewMemberModal from './components/newMemberModal';
import PinModal from './components/pinModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('usher');
  const [service, setService] = useState(null);
  const [servicesList, setServicesList] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [members, setMembers] = useState([]);
  const [dashboard, setDashboard] = useState({
    totalPresent: 0,
    firstTimers: [],
    absentees: [],
    frequentAbsenteeCount: 0,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState(() =>
    JSON.parse(localStorage.getItem('offline_queue') || '[]')
  );
  const [loading, setLoading] = useState(true);

  const [newModalState, setNewModalState] = useState({ open: false, initialName: '' });
  const [isTeamsUnlocked, setIsTeamsUnlocked] = useState(
    () => sessionStorage.getItem('teams_unlocked') === 'true'
  );
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('offline_queue', JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  const loadForService = async (targetService) => {
    setService(targetService);
    setSelectedServiceId(targetService.id);
    localStorage.setItem('cached_service', JSON.stringify(targetService));

    const membersData = await api.getMembers(targetService.id);
    setMembers(membersData);
    localStorage.setItem('cached_members', JSON.stringify(membersData));
  };

  const loadInitialData = async () => {
    try {
      const todayService = await api.getTodayService();
      await loadForService(todayService);
    } catch {
      const cachedService = JSON.parse(localStorage.getItem('cached_service') || 'null');
      const cachedMembers = JSON.parse(localStorage.getItem('cached_members') || '[]');
      if (cachedService) {
        setService(cachedService);
        setSelectedServiceId((prev) => prev || cachedService.id);
      }
      if (cachedMembers.length) setMembers(cachedMembers);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!isOffline && offlineQueue.length > 0 && service) {
      (async () => {
        try {
          for (const memberId of offlineQueue) {
            await api.checkInMember(service.id, memberId);
          }
          setOfflineQueue([]);
          localStorage.removeItem('offline_queue');
          loadInitialData();
        } catch {
          // Retry on next connection event
        }
      })();
    }
  }, [isOffline, offlineQueue, service]);

  useEffect(() => {
    if (activeTab === 'teams') {
      api.getAllServices().then(setServicesList);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'teams' && selectedServiceId) {
      api.getTeamDashboard(selectedServiceId).then(setDashboard);
    }
  }, [activeTab, selectedServiceId]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => {
      const fullName = String(m.full_name ?? '').toLowerCase();
      const phone = String(m.phone ?? '').toLowerCase();
      const course = String(m.course ?? '').toLowerCase();
      const level = String(m.level ?? '').toLowerCase();

      return (
        fullName.includes(q) ||
        phone.includes(q) ||
        course.includes(q) ||
        level.includes(q)
      );
    });
  }, [members, searchQuery]);

  const handleCheckIn = async (memberId) => {
    if (!service?.id) {
      alert('No active service selected.');
      return;
    }

    const previousMembers = members;
    const updated = members.map((m) => (m.id === memberId ? { ...m, is_present: 1 } : m));
    setMembers(updated);
    localStorage.setItem('cached_members', JSON.stringify(updated));

    try {
      await api.checkInMember(service.id, memberId);
    } catch (err) {
      console.error('Check-in error:', err);
      if (!navigator.onLine) {
        setOfflineQueue((prev) => [...new Set([...prev, memberId])]);
      } else {
        alert(err.response?.data?.error || err.message || 'Check-in failed');
        setMembers(previousMembers);
        localStorage.setItem('cached_members', JSON.stringify(previousMembers));
      }
    }
  };

  const handleRegisterNewcomer = async (formData) => {
    if (!service) return;
    try {
      await api.registerNewcomer({ ...formData, service_id: service.id });
      setNewModalState({ open: false, initialName: '' });
      setSearchQuery('');
      await loadForService(service);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not register member. Check connection.');
    }
  };

  const handleCreateService = async ({ title, service_date }) => {
    const created = await api.createService({ title, service_date });
    await loadForService(created);
    const updatedServices = await api.getAllServices();
    setServicesList(updatedServices);
  };

  const handleSwitchTab = (tab) => {
    if (tab === 'usher') return setActiveTab('usher');
    if (isTeamsUnlocked) return setActiveTab('teams');
    setPinError('');
    setShowPinModal(true);
  };

  const handleVerifyPin = async (pin) => {
    try {
      const res = await api.verifyPin(pin);
      if (res.authorized) {
        sessionStorage.setItem('teams_unlocked', 'true');
        setIsTeamsUnlocked(true);
        setShowPinModal(false);
        setActiveTab('teams');
      }
    } catch (err) {
      setPinError(err.response?.data?.error || 'Incorrect PIN');
    }
  };

  const handleLockView = () => {
    sessionStorage.removeItem('teams_unlocked');
    setIsTeamsUnlocked(false);
    setActiveTab('usher');
  };

  const handleCycleFollowUp = async (memberId, currentStatus) => {
    const order = ['pending', 'contacted', 'visited'];
    const nextStatus = order[(order.indexOf(currentStatus) + 1) % order.length];
    await api.updateFollowUp(memberId, selectedServiceId, nextStatus);
    const updated = await api.getTeamDashboard(selectedServiceId);
    setDashboard(updated);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Loading Fellowship Directory...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <Header
        serviceTitle={service?.title}
        activeTab={activeTab}
        isTeamsUnlocked={isTeamsUnlocked}
        onSwitchTab={handleSwitchTab}
      />

      {isOffline && (
        <div className="bg-amber-500 text-white text-xs px-4 py-2 flex items-center justify-center gap-2 font-medium">
          <WifiOff className="w-4 h-4" />
          Offline Mode: Check-ins saved locally ({offlineQueue.length} queued)
        </div>
      )}

      <main className="max-w-xl mx-auto px-4 pt-4">
        {activeTab === 'usher' ? (
          <CheckInView
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filteredMembers={filteredMembers}
            onCheckIn={handleCheckIn}
            onOpenNewModal={(initialName) => setNewModalState({ open: true, initialName })}
          />
        ) : (
          <TeamsView
            servicesList={servicesList}
            selectedServiceId={selectedServiceId}
            onSelectService={setSelectedServiceId}
            onCreateService={handleCreateService}
            dashboard={dashboard}
            onExportCsv={() => window.open(api.getExportCsvUrl(selectedServiceId), '_blank')}
            onLockView={handleLockView}
            onCycleFollowUp={handleCycleFollowUp}
            onSendNewsletter={api.sendNewsletter}
          />
        )}
      </main>

      <NewMemberModal
        isOpen={newModalState.open}
        initialName={newModalState.initialName}
        onClose={() => setNewModalState({ open: false, initialName: '' })}
        onSubmit={handleRegisterNewcomer}
      />

      <PinModal
        isOpen={showPinModal}
        error={pinError}
        onClose={() => setShowPinModal(false)}
        onVerify={handleVerifyPin}
      />
    </div>
  );
}