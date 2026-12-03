import React, { useState, useEffect, useMemo } from 'react';
import { WifiOff } from 'lucide-react';
import { api } from './services/api';
import Header from './components/header';
import CheckInView from './components/checkInView';
import TeamsView from './components/teamView';
import NewMemberModal from './components/newMemberModal';
import PinModal from './components/pinModal';

function safeJsonParse(raw, fallback) {
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

const EMPTY_DASHBOARD = {
  totalPresent: 0,
  firstTimers: [],
  absentees: [],
  frequentAbsenteeCount: 0,
};

const EMPTY_ANALYTICS = {
  serviceTrends: [],
  byLevel: [],
  topCourses: [],
  retention: {
    total_directory: 0,
    active_first_timers: 0,
    established_members: 0,
    graduated_first_timers: 0,
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('usher');
  const [service, setService] = useState(null);
  const [servicesList, setServicesList] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [members, setMembers] = useState([]);
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [dashboardError, setDashboardError] = useState('');
  const [analytics, setAnalytics] = useState(EMPTY_ANALYTICS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    const parsed = safeJsonParse(localStorage.getItem('offline_queue') || '[]', []);
    return Array.isArray(parsed) ? parsed : [];
  });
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
    if (!targetService?.id) return;
    setService(targetService);
    setSelectedServiceId(targetService.id);
    localStorage.setItem('cached_service', JSON.stringify(targetService));

    const membersData = await api.getMembers(targetService.id);
    const safeMembers = Array.isArray(membersData) ? membersData : [];
    setMembers(safeMembers);
    localStorage.setItem('cached_members', JSON.stringify(safeMembers));
  };

  const loadInitialData = async () => {
    try {
      const todayService = await api.getTodayService();
      await loadForService(todayService);
    } catch {
      const cachedService = safeJsonParse(localStorage.getItem('cached_service') || 'null', null);
      const cachedMembers = safeJsonParse(localStorage.getItem('cached_members') || '[]', []);
      if (cachedService?.id) {
        setService(cachedService);
        setSelectedServiceId((prev) => prev || cachedService.id);
      }
      if (Array.isArray(cachedMembers) && cachedMembers.length) {
        setMembers(cachedMembers);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!isOffline && offlineQueue.length > 0 && service?.id) {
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

  const fetchDashboard = async (serviceId) => {
    if (!serviceId) return;
    try {
      setDashboardError('');
      const data = await api.getTeamDashboard(serviceId);
      setDashboard({
        totalPresent: Number(data?.totalPresent) || 0,
        firstTimers: Array.isArray(data?.firstTimers) ? data.firstTimers : [],
        absentees: Array.isArray(data?.absentees) ? data.absentees : [],
        frequentAbsenteeCount: Number(data?.frequentAbsenteeCount) || 0,
      });
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setDashboardError(err.response?.data?.error || 'Could not load team dashboard.');
    }
  };

  const fetchAnalytics = async () => {
    try {
      const data = await api.getTeamAnalytics();
      setAnalytics({
        serviceTrends: Array.isArray(data?.serviceTrends) ? data.serviceTrends : [],
        byLevel: Array.isArray(data?.byLevel) ? data.byLevel : [],
        topCourses: Array.isArray(data?.topCourses) ? data.topCourses : [],
        retention: {
          total_directory: Number(data?.retention?.total_directory) || 0,
          active_first_timers: Number(data?.retention?.active_first_timers) || 0,
          established_members: Number(data?.retention?.established_members) || 0,
          graduated_first_timers: Number(data?.retention?.graduated_first_timers) || 0,
        },
      });
    } catch (err) {
      console.error('Analytics fetch error:', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'teams') {
      api
        .getAllServices()
        .then((list) => {
          const safeList = Array.isArray(list) ? list : [];
          setServicesList(safeList);
          if (!selectedServiceId && safeList.length > 0) {
            setSelectedServiceId(safeList[0].id);
          }
        })
        .catch((err) => {
          console.error('Services fetch error:', err);
        });
      fetchAnalytics();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'teams' && selectedServiceId) {
      fetchDashboard(selectedServiceId);
    }
  }, [activeTab, selectedServiceId]);

  const filteredMembers = useMemo(() => {
    const safeList = Array.isArray(members) ? members : [];
    const q = (searchQuery ?? '').trim().toLowerCase();
    if (!q) return safeList;
    return safeList.filter((m) => {
      if (!m) return false;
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
      const res = await api.checkInMember(service.id, memberId);
      if (res?.graduated) {
        const graduatedMembers = updated.map((m) =>
          m.id === memberId ? { ...m, is_first_timer: false } : m
        );
        setMembers(graduatedMembers);
        localStorage.setItem('cached_members', JSON.stringify(graduatedMembers));
      }
      if (activeTab === 'teams') {
        fetchAnalytics();
      }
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
    if (!service?.id) {
      alert('No active service selected.');
      return false;
    }
    try {
      await api.registerNewcomer({ ...formData, service_id: service.id });
      setNewModalState({ open: false, initialName: '' });
      setSearchQuery('');
      await loadForService(service);
      if (activeTab === 'teams') {
        fetchAnalytics();
      }
      return true;
    } catch (err) {
      alert(err.response?.data?.error || 'Could not register member. Check connection.');
      return false;
    }
  };

  const handleCreateService = async ({ title, service_date }) => {
    const created = await api.createService({ title, service_date });
    await loadForService(created);
    const updatedServices = await api.getAllServices();
    setServicesList(Array.isArray(updatedServices) ? updatedServices : []);
    await fetchAnalytics();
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
      if (res?.authorized) {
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
    if (!selectedServiceId) return;
    const order = ['pending', 'contacted', 'visited'];
    const currentIndex = order.indexOf(currentStatus);
    const nextStatus = order[(currentIndex + 1) % order.length];
    try {
      await api.updateFollowUp(memberId, selectedServiceId, nextStatus);
      await fetchDashboard(selectedServiceId);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update follow-up status.');
    }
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
            dashboardError={dashboardError}
            analytics={analytics}
            onExportCsv={() => {
              if (selectedServiceId) {
                window.open(api.getExportCsvUrl(selectedServiceId), '_blank');
              }
            }}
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
