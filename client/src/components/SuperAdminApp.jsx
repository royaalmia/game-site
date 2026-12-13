import React, { useState, useEffect } from 'react';
import { apiFetch, setAuthToken } from '../utils/api';
import { 
  ShieldCheck, DollarSign, Users, Swords, Settings, 
  CheckCircle2, XCircle, ArrowLeft, RefreshCw, AlertTriangle, 
  Search, Check, X, HelpCircle, Trophy, Globe, Eye, Lock,
  Plus, Trash2, LogIn, UserPlus
} from 'lucide-react';

const ADMIN_ROLES = [
  'Super Admin',
  'Game Manager',
  'Moderator',
  'Finance Manager',
  'Support Agent'
];

export default function SuperAdminApp({ onBack }) {
  const [currentRole, setCurrentRole] = useState('Super Admin');
  const VALID_TABS = ['overview', 'deposits', 'withdrawals', 'users', 'matches', 'complaints', 'tournaments', 'banners', 'fraud', 'settings'];
  const parseAdminTab = () => {
    const seg = window.location.pathname.toLowerCase().replace(/^\/admin\/?/, '').split('/')[0];
    if (!seg || seg === 'dashboard') return 'overview';
    return VALID_TABS.includes(seg) ? seg : 'overview';
  };
  const [activeTab, setActiveTabState] = useState(parseAdminTab);
  const [depositFilter, setDepositFilter] = useState('all');
  const [withdrawFilter, setWithdrawFilter] = useState('all');

  const setActiveTab = (tabId) => {
    setActiveTabState(tabId);
    const nextUrl = tabId === 'overview' ? '/admin' : `/admin/${tabId}`;
    if (window.location.pathname !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
  };

  useEffect(() => {
    const onPop = () => setActiveTabState(parseAdminTab());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [stats, setStats] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [users, setUsers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchUser, setSearchUser] = useState('');
  const [balanceModalUser, setBalanceModalUser] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustNote, setAdjustNote] = useState('');
  const [msg, setMsg] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [fraudReport, setFraudReport] = useState(null);

  // Add User Modal State
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newBalance, setNewBalance] = useState('100');
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [createUserLoading, setCreateUserLoading] = useState(false);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [sRes, dRes, wRes, uRes, setRes, mRes, cRes, tRes, aRes, fRes] = await Promise.all([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/admin/deposits'),
        apiFetch('/api/admin/withdrawals'),
        apiFetch('/api/admin/users'),
        apiFetch('/api/admin/settings'),
        apiFetch('/api/admin/matches'),
        apiFetch('/api/complaints/all').catch(() => ({ complaints: [] })),
        apiFetch('/api/tournaments').catch(() => ({ tournaments: [] })),
        apiFetch('/api/admin/audit-logs').catch(() => ({ auditLogs: [] })),
        apiFetch('/api/admin/fraud-report').catch(() => ({ fraudReport: null }))
      ]);
      setStats(sRes.stats);
      setDeposits(dRes.deposits || []);
      setWithdrawals(wRes.withdrawals || []);
      setUsers(uRes.users || []);
      setSettings(setRes.settings || {});
      setMatches(mRes.matches || []);
      setComplaints(cRes.complaints || []);
      setTournaments(tRes.tournaments || []);
      setAuditLogs(aRes.auditLogs || []);
      setFraudReport(fRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const addAuditLog = (action, target) => {
    setAuditLogs(prev => [
      { id: Date.now().toString(), action, target, admin: currentRole, timestamp: new Date().toLocaleTimeString() },
      ...prev
    ]);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreateUserLoading(true);
    try {
      await apiFetch('/api/admin/users/create', {
        method: 'POST',
        body: JSON.stringify({
          username: newUsername,
          email: newEmail,
          phone: newPhone,
          password: newPassword,
          balance: parseFloat(newBalance) || 0,
          isAdmin: newIsAdmin
        })
      });
      setMsg(`User ${newUsername} created successfully!`);
      setShowCreateUserModal(false);
      setNewUsername('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setNewBalance('100');
      setNewIsAdmin(false);
      fetchAllData();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      alert(err.message);
    } finally {
      setCreateUserLoading(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${u.username}"?`)) {
      return;
    }
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      setMsg(`User ${u.username} deleted.`);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const res = await apiFetch('/api/admin/backup');
      const blob = new Blob([JSON.stringify(res.backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bd999-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg('Full database backup downloaded!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRestoreBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiFetch('/api/admin/restore', {
        method: 'POST',
        body: JSON.stringify({ backup: parsed })
      });
      setMsg(`Restored ${res.users} users & ${res.transactions} transactions!`);
      fetchAllData();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      alert('Failed to restore backup: ' + err.message);
    }
  };

  const handleImpersonateUser = async (u) => {
    try {
      const res = await apiFetch(`/api/admin/users/${u.id}/impersonate`, { method: 'POST' });
      if (res.token) {
        setAuthToken(res.token);
        localStorage.setItem('ludu_user', JSON.stringify(res.user));
        // Redirect directly to main gaming site
        window.history.pushState({}, '', '/');
        window.location.reload();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleApproveDeposit = async (id, d) => {
    try {
      await apiFetch(`/api/admin/deposits/${id}/approve`, { method: 'POST' });
      setMsg('Deposit approved & balance credited!');
      addAuditLog('Deposit Approved', `${d.username} (+${d.amount} ৳)`);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRejectDeposit = async (id, d) => {
    const reason = prompt("Enter rejection reason:", "Invalid TrxID");
    if (!reason) return;
    try {
      await apiFetch(`/api/admin/deposits/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      setMsg('Deposit rejected.');
      addAuditLog('Deposit Rejected', `${d.username} (${reason})`);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleApproveWithdrawal = async (id, w) => {
    try {
      await apiFetch(`/api/admin/withdrawals/${id}/approve`, { method: 'POST' });
      setMsg('Withdrawal payout completed!');
      addAuditLog('Withdrawal Approved', `${w.username} (-${w.amount} ৳)`);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRejectWithdrawal = async (id, w) => {
    const reason = prompt("Enter rejection reason (will refund player):", "Account Invalid");
    if (!reason) return;
    try {
      await apiFetch(`/api/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      setMsg('Withdrawal rejected & refunded.');
      addAuditLog('Withdrawal Rejected', `${w.username} (${reason})`);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleResolveComplaint = async (id, action) => {
    try {
      await apiFetch(`/api/complaints/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ action, resolutionNote: `Admin ${action}` })
      });
      setMsg(`Dispute marked as ${action}.`);
      addAuditLog('Dispute Resolved', `#${id.slice(0, 6)} (${action})`);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleBan = async (u) => {
    try {
      const res = await apiFetch(`/api/admin/users/${u.id}/ban`, { method: 'PUT' });
      setMsg(`User ${u.username} is now ${res.isBanned ? 'banned' : 'unbanned'}.`);
      addAuditLog(res.isBanned ? 'User Banned' : 'User Unbanned', u.username);
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAdjustBalance = async (e) => {
    e.preventDefault();
    if (!balanceModalUser) return;
    try {
      await apiFetch(`/api/admin/users/${balanceModalUser.id}/balance`, {
        method: 'PUT',
        body: JSON.stringify({ amount: adjustAmount, note: adjustNote })
      });
      setMsg(`Balance updated for ${balanceModalUser.username}!`);
      addAuditLog('Balance Adjusted', `${balanceModalUser.username} (${adjustAmount} ৳)`);
      setBalanceModalUser(null);
      setAdjustAmount('');
      setAdjustNote('');
      fetchAllData();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      if (res?.settings) {
        setSettings(res.settings);
      }
      setMsg('Platform settings saved and live on main site!');
      addAuditLog('Settings Updated', 'Commission, Game Modes & Rules');
      fetchAllData();
      setTimeout(() => setMsg(''), 3500);
    } catch (err) {
      alert(err.message);
    }
  };

  const quickUpdateGameStatus = async (gameId, nextStatus) => {
    if (!settings) return;
    const updatedSettings = {
      ...settings,
      gameStatuses: { ...(settings.gameStatuses || {}), [gameId]: nextStatus },
      gamesEnabled: { ...(settings.gamesEnabled || {}), [gameId]: nextStatus === 'on' }
    };
    setSettings(updatedSettings);
    try {
      const res = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          gameStatuses: updatedSettings.gameStatuses,
          gamesEnabled: updatedSettings.gamesEnabled
        })
      });
      if (res?.settings) setSettings(res.settings);
      setMsg(`${gameId.toUpperCase()} set to ${nextStatus.toUpperCase()} (Live)!`);
      setTimeout(() => setMsg(''), 2500);
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredUsers = users.filter(u => 
    u.username?.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.phone?.includes(searchUser)
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Bar with Exit to Main Site button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-purple-500/30 p-4 sm:p-5 rounded-3xl shadow-2xl">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-bold"
            title="Back to Gaming Site"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Back to Gaming Site</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h1 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                Super Admin Console
              </h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Escrow Commission & Multi-Role Operations
            </p>
          </div>
        </div>

        {/* Role Selector & Refresh */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <select
            value={currentRole}
            onChange={(e) => setCurrentRole(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-purple-300 font-bold focus:outline-none"
          >
            {ADMIN_ROLES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          <button
            onClick={fetchAllData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {msg && (
        <div className="fixed top-4 right-4 z-[90] px-4 py-3 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center gap-2 shadow-[0_10px_30px_rgba(16,185,129,0.45)] border border-emerald-300 animate-bounce">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* Mobile Navigation Tabs (Hidden on Desktop where Left Sidebar is shown) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:hidden gap-1.5 pb-2 text-xs font-bold border-b border-slate-800">
        {[
          { id: 'overview', label: 'Dashboard', icon: DollarSign },
          { id: 'deposits', label: `Recharge (${stats?.pendingDepositsCount || 0})`, icon: DollarSign },
          { id: 'withdrawals', label: `Withdrawals (${stats?.pendingWithdrawalsCount || 0})`, icon: DollarSign },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'matches', label: 'Live Matches', icon: Swords },
          { id: 'complaints', label: `Disputes (${complaints.filter(c => c.status === 'pending').length})`, icon: HelpCircle },
          { id: 'tournaments', label: `Tournaments (${tournaments.length})`, icon: Trophy },
          { id: 'banners', label: 'Banners', icon: Globe },
          { id: 'fraud', label: 'Sub-Admins & Fraud', icon: ShieldCheck },
          { id: 'settings', label: 'System Settings', icon: Settings }
        ].map(tab => {
          const Icon = tab.icon;
          const isSel = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 rounded-xl flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                isSel ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'text-slate-400 hover:text-white bg-[#0d1321]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Left Sidebar + Main Section Container (Matching Master Admin Reference) */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#0d1321] border border-slate-800/90 rounded-3xl p-4 space-y-4 sticky top-4 shadow-2xl">
          {/* Sidebar Brand Header */}
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-sm shadow-lg">
              B
            </div>
            <div>
              <div className="font-black text-white text-sm leading-none">BD999</div>
              <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 text-[9px] font-black uppercase">
                MASTER ADMIN
              </span>
            </div>
          </div>

          <div className="space-y-1">
            {[
              { id: 'overview', label: 'Dashboard', icon: DollarSign },
              { id: 'deposits', label: 'Recharge Requests', badge: stats?.pendingDepositsCount || 0, icon: DollarSign },
              { id: 'withdrawals', label: 'Withdrawal Requests', badge: stats?.pendingWithdrawalsCount || 0, badgeColor: 'bg-amber-500 text-slate-950', icon: DollarSign },
              { id: 'users', label: `Users Management`, icon: Users },
              { id: 'matches', label: 'Live Matches', icon: Swords },
              { id: 'complaints', label: 'Disputes & Support', badge: complaints.filter(c => c.status === 'pending').length, icon: HelpCircle },
              { id: 'tournaments', label: 'Tournaments', icon: Trophy },
              { id: 'banners', label: 'Home Page Banners', icon: Globe },
              { id: 'settings', label: 'Payment & Settings', icon: Settings },
              { id: 'fraud', label: 'Sub-Admins & Fraud', icon: ShieldCheck }
            ].map(tab => {
              const Icon = tab.icon;
              const isSel = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs font-bold transition cursor-pointer ${
                    isSel
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${tab.badgeColor || 'bg-rose-500 text-white'}`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-2">
            <button
              onClick={onBack}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-400" /> Open User App
            </button>
          </div>
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-6">

      {/* MODULE: OVERVIEW (GRAPHICAL ANALYTICS) */}
      {activeTab === 'overview' && stats && (() => {
        const totalDep = deposits.filter(d => d.status === 'approved').reduce((s, d) => s + (d.amount || 0), 0);
        const totalWd = withdrawals.filter(w => w.status === 'approved').reduce((s, w) => s + (w.amount || 0), 0);
        const totalUserBal = users.reduce((s, u) => s + (u.balance || 0), 0);
        const maxBar = Math.max(100, totalDep, totalWd, stats.totalVolumeWagered, stats.totalCommissionEarned, totalUserBal);
        const gameCounts = {
          Ludo: matches.filter(m => m.gameType === 'ludo').length,
          Chess: matches.filter(m => m.gameType === 'chess').length,
          Carrom: matches.filter(m => m.gameType === 'carrom').length,
          'Super Ace': users.reduce((s, u) => s + (u.casinoStats?.super_ace?.totalBet ? 1 : 0), 0),
          Aviator: users.reduce((s, u) => s + (u.casinoStats?.aviator?.totalBet ? 1 : 0), 0)
        };
        const maxGameCount = Math.max(1, ...Object.values(gameCounts));

        return (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-gradient-to-br from-slate-900 to-emerald-950/30 border border-emerald-500/30 rounded-3xl p-4 sm:p-5 shadow-lg">
              <span className="text-xs font-bold text-slate-400 block mb-1">Platform Profit</span>
              <span className="text-2xl font-black text-emerald-400 font-mono">
                {stats.totalCommissionEarned.toFixed(2)} BDT
              </span>
              <span className="text-[10px] text-emerald-300/70 block mt-1">5% Escrow + House Edge</span>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-indigo-950/30 border border-indigo-500/30 rounded-3xl p-4 sm:p-5 shadow-lg">
              <span className="text-xs font-bold text-slate-400 block mb-1">Total Wager Volume</span>
              <span className="text-2xl font-black text-white font-mono">
                {stats.totalVolumeWagered.toFixed(2)} BDT
              </span>
              <span className="text-[10px] text-indigo-300/70 block mt-1">All Games Combined</span>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-cyan-950/30 border border-cyan-500/30 rounded-3xl p-4 sm:p-5 shadow-lg">
              <span className="text-xs font-bold text-slate-400 block mb-1">Registered Players</span>
              <span className="text-2xl font-black text-cyan-400 font-mono">{stats.totalUsers}</span>
              <span className="text-[10px] text-cyan-300/70 block mt-1">Total Wallet: {totalUserBal.toFixed(0)} BDT</span>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-amber-950/30 border border-amber-500/30 rounded-3xl p-4 sm:p-5 shadow-lg">
              <span className="text-xs font-bold text-slate-400 block mb-1">Pending Approvals</span>
              <span className="text-2xl font-black text-amber-400 font-mono">
                {(stats.pendingDepositsCount || 0) + (stats.pendingWithdrawalsCount || 0)}
              </span>
              <span className="text-[10px] text-amber-300/70 block mt-1">
                {stats.pendingDepositsCount || 0} Deposits • {stats.pendingWithdrawalsCount || 0} Withdrawals
              </span>
            </div>
          </div>

          {/* Graphical Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Financial Overview Bar Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Financial Cashflow Analytics</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">LIVE</span>
              </div>
              <div className="space-y-3 text-xs">
                {[
                  { label: 'Approved Deposits', val: totalDep, color: 'bg-emerald-500', text: 'text-emerald-400' },
                  { label: 'Approved Withdrawals', val: totalWd, color: 'bg-rose-500', text: 'text-rose-400' },
                  { label: 'Total Wager Volume', val: stats.totalVolumeWagered, color: 'bg-indigo-500', text: 'text-indigo-400' },
                  { label: 'User Wallet Liability', val: totalUserBal, color: 'bg-cyan-500', text: 'text-cyan-400' },
                  { label: 'Platform Net Profit', val: stats.totalCommissionEarned, color: 'bg-amber-500', text: 'text-amber-400' }
                ].map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between font-bold">
                      <span className="text-slate-300">{item.label}</span>
                      <span className={`font-mono ${item.text}`}>{item.val.toFixed(2)} BDT</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all duration-700`}
                        style={{ width: `${Math.min(100, Math.max(4, (item.val / maxBar) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Game Activity & Live Status Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Game Activity & Live Status</h3>
                <span className="text-[10px] text-slate-400">Matches & Active Players</span>
              </div>
              <div className="space-y-3 text-xs">
                {[
                  { id: 'ludo', name: 'Ludo Pro', count: gameCounts.Ludo, color: 'bg-amber-500' },
                  { id: 'chess', name: 'Chess Master', count: gameCounts.Chess, color: 'bg-cyan-500' },
                  { id: 'carrom', name: 'Carrom Clash', count: gameCounts.Carrom, color: 'bg-emerald-500' },
                  { id: 'super_ace', name: 'Super Ace', count: gameCounts['Super Ace'], color: 'bg-yellow-400' },
                  { id: 'aviator', name: 'Aviator', count: gameCounts.Aviator, color: 'bg-rose-500' }
                ].map(g => {
                  const status = settings?.gameStatuses?.[g.id] || 'on';
                  return (
                    <div key={g.id} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{g.name}</span>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                            status === 'on' ? 'bg-emerald-500/20 text-emerald-400' :
                            status === 'maintenance' ? 'bg-amber-500/20 text-amber-400' :
                            'bg-rose-500/20 text-rose-400'
                          }`}>
                            {status === 'on' ? 'Active' : status === 'maintenance' ? 'Maintenance' : 'Off'}
                          </span>
                        </div>
                        <span className="font-mono text-slate-400">{g.count} sessions</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full ${g.color} rounded-full transition-all duration-700`}
                          style={{ width: `${Math.min(100, Math.max(8, (g.count / maxGameCount) * 100))}%` }}
                        />
                      </div>
                      {/* Instant Live Toggle */}
                      <div className="flex items-center justify-end gap-1 pt-0.5">
                        {['on', 'maintenance', 'off'].map(stOpt => (
                          <button
                            key={stOpt}
                            type="button"
                            onClick={() => quickUpdateGameStatus(g.id, stOpt)}
                            className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border cursor-pointer transition ${
                              status === stOpt
                                ? stOpt === 'on'
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : stOpt === 'maintenance'
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : 'bg-rose-500 text-white border-rose-400'
                                : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-white'
                            }`}
                          >
                            {stOpt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detailed 7-Day Cashflow & Game Share Donut Row */}
          {(() => {
            const days = Array.from({ length: 7 }, (_, i) => {
              const d = new Date();
              d.setDate(d.getDate() - (6 - i));
              const key = d.toISOString().slice(0, 10);
              const label = d.toLocaleDateString('en-US', { weekday: 'short' });
              const depAmt = deposits
                .filter(x => x.status === 'approved' && (x.createdAt || '').startsWith(key))
                .reduce((s, x) => s + (x.amount || 0), 0);
              const wdAmt = withdrawals
                .filter(x => x.status === 'approved' && (x.createdAt || '').startsWith(key))
                .reduce((s, x) => s + (x.amount || 0), 0);
              return { key, label, depAmt, wdAmt };
            });
            const maxDay = Math.max(100, ...days.map(d => Math.max(d.depAmt, d.wdAmt)));

            const totalSessions = Math.max(1, Object.values(gameCounts).reduce((a, b) => a + b, 0));
            const donutData = [
              { label: 'Ludo', val: gameCounts.Ludo, color: '#f59e0b' },
              { label: 'Chess', val: gameCounts.Chess, color: '#06b6d4' },
              { label: 'Carrom', val: gameCounts.Carrom, color: '#10b981' },
              { label: 'Super Ace', val: gameCounts['Super Ace'], color: '#facc15' },
              { label: 'Aviator', val: gameCounts.Aviator, color: '#f43f5e' }
            ];
            let accPct = 0;
            const radius = 42;
            const circ = 2 * Math.PI * radius;

            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* 7-Day Dual Bar Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">7-Day Deposits vs Withdrawals</h3>
                    <div className="flex items-center gap-3 text-[10px] font-bold">
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" /> Deposits
                      </span>
                      <span className="flex items-center gap-1 text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-rose-500" /> Withdrawals
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-2 h-40 items-end pt-4 border-b border-slate-800 pb-2">
                    {days.map(day => (
                      <div key={day.key} className="flex flex-col items-center h-full justify-end gap-1">
                        <div className="flex items-end gap-1 h-28 w-full justify-center">
                          <div
                            title={`Deposits: ${day.depAmt} BDT`}
                            className="w-2.5 sm:w-3 bg-emerald-500 rounded-t-md transition-all"
                            style={{ height: `${Math.max(6, (day.depAmt / maxDay) * 100)}%` }}
                          />
                          <div
                            title={`Withdrawals: ${day.wdAmt} BDT`}
                            className="w-2.5 sm:w-3 bg-rose-500 rounded-t-md transition-all"
                            style={{ height: `${Math.max(6, (day.wdAmt / maxDay) * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">{day.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Game Share Donut Chart */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Game Popularity Share</h3>
                    <span className="text-[10px] text-slate-400 font-mono">{totalSessions} Total</span>
                  </div>
                  <div className="flex items-center gap-6">
                    <svg viewBox="0 0 110 110" className="w-28 h-28 shrink-0 -rotate-90">
                      <circle cx="55" cy="55" r={radius} fill="none" stroke="#1e293b" strokeWidth="14" />
                      {donutData.map((seg) => {
                        const pct = seg.val / totalSessions;
                        const dash = pct * circ;
                        const offset = -accPct * circ;
                        accPct += pct;
                        return (
                          <circle
                            key={seg.label}
                            cx="55"
                            cy="55"
                            r={radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="14"
                            strokeDasharray={`${dash} ${circ - dash}`}
                            strokeDashoffset={offset}
                          />
                        );
                      })}
                    </svg>
                    <div className="flex-1 space-y-2 text-xs">
                      {donutData.map(seg => (
                        <div key={seg.label} className="flex items-center justify-between">
                          <span className="flex items-center gap-2 text-slate-300 font-semibold">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                            {seg.label}
                          </span>
                          <span className="font-mono font-bold text-white">
                            {((seg.val / totalSessions) * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Audit Logs */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl">
            <h3 className="text-sm font-bold text-white mb-3">Live Administrative Audit Trail</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
              {auditLogs.length === 0 ? (
                <div className="text-slate-500 py-4 text-center">No recent audit logs recorded.</div>
              ) : (
                auditLogs.map(l => (
                  <div key={l.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-850 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-purple-300">{l.action}</span>
                      <span className="text-slate-400 ml-2">{l.target}</span>
                      {l.details && <span className="text-slate-500 block text-[10px]">{l.details}</span>}
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {l.admin} • {new Date(l.timestamp || l.createdAt || Date.now()).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* MODULE: DEPOSITS */}
      {activeTab === 'deposits' && (() => {
        const filteredDeposits = deposits.filter(d => depositFilter === 'all' ? true : d.status === depositFilter);
        const approvedDepSum = deposits.filter(d => d.status === 'approved').reduce((s, d) => s + (d.amount || 0), 0);
        const pendingDepSum = deposits.filter(d => d.status === 'pending').reduce((s, d) => s + (d.amount || 0), 0);
        return (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white">Player Balance Deposits</h2>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {['all', 'pending', 'approved', 'rejected'].map(f => (
                <button
                  key={f}
                  onClick={() => setDepositFilter(f)}
                  className={`px-3 py-1 rounded-xl capitalize cursor-pointer ${
                    depositFilter === f ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Approved Total</span>
              <span className="font-mono font-black text-emerald-400">{approvedDepSum.toFixed(0)} BDT</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Pending Volume</span>
              <span className="font-mono font-black text-amber-400">{pendingDepSum.toFixed(0)} BDT</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Total Requests</span>
              <span className="font-mono font-black text-white">{deposits.length}</span>
            </div>
          </div>

          {filteredDeposits.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">No deposit records found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400">
                  <tr>
                    <th className="py-3 px-3">Player</th>
                    <th className="py-3 px-3">Method</th>
                    <th className="py-3 px-3">Sender Phone</th>
                    <th className="py-3 px-3">TrxID</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredDeposits.map(d => (
                    <tr key={d.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-bold text-white">{d.username}</td>
                      <td className="py-3 px-3 text-amber-400 font-semibold">{d.paymentMethod}</td>
                      <td className="py-3 px-3 font-mono">{d.senderNumber || 'N/A'}</td>
                      <td className="py-3 px-3 font-mono font-bold text-white">{d.trxId}</td>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-400">+{d.amount} ৳</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          d.status === 'completed' || d.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
                          d.status === 'pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {d.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApproveDeposit(d.id, d)}
                              className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => handleRejectDeposit(d.id, d)}
                              className="px-2.5 py-1 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[10px]">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        );
      })()}

      {/* MODULE: WITHDRAWALS */}
      {activeTab === 'withdrawals' && (() => {
        const filteredWithdrawals = withdrawals.filter(w => withdrawFilter === 'all' ? true : w.status === withdrawFilter);
        const paidWdSum = withdrawals.filter(w => w.status === 'approved').reduce((s, w) => s + (w.amount || 0), 0);
        const pendingWdSum = withdrawals.filter(w => w.status === 'pending').reduce((s, w) => s + (w.amount || 0), 0);
        return (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white">Player Withdrawal Requests</h2>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {['all', 'pending', 'approved', 'rejected'].map(f => (
                <button
                  key={f}
                  onClick={() => setWithdrawFilter(f)}
                  className={`px-3 py-1 rounded-xl capitalize cursor-pointer ${
                    withdrawFilter === f ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Total Paid Out</span>
              <span className="font-mono font-black text-rose-400">{paidWdSum.toFixed(0)} BDT</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Pending Payouts</span>
              <span className="font-mono font-black text-amber-400">{pendingWdSum.toFixed(0)} BDT</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Total Requests</span>
              <span className="font-mono font-black text-white">{withdrawals.length}</span>
            </div>
          </div>

          {filteredWithdrawals.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">No withdrawal requests found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400">
                  <tr>
                    <th className="py-3 px-3">Player</th>
                    <th className="py-3 px-3">Method</th>
                    <th className="py-3 px-3">Account Number</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredWithdrawals.map(w => (
                    <tr key={w.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-3 font-bold text-white">{w.username}</td>
                      <td className="py-3 px-3 text-amber-400 font-semibold">{w.paymentMethod}</td>
                      <td className="py-3 px-3 font-mono">{w.accountNo}</td>
                      <td className="py-3 px-3 font-mono font-bold text-rose-400">-{w.amount} ৳</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          w.status === 'completed' || w.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
                          w.status === 'pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {w.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApproveWithdrawal(w.id, w)}
                              className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve Payout
                            </button>
                            <button
                              onClick={() => handleRejectWithdrawal(w.id, w)}
                              className="px-2.5 py-1 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Reject & Refund
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[10px]">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        );
      })()}

      {/* MODULE: DISPUTES & COMPLAINTS */}
      {activeTab === 'complaints' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white">Player Disputes & Tickets</h2>
          {complaints.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">No pending disputes reported.</div>
          ) : (
            <div className="space-y-3">
              {complaints.map(c => (
                <div key={c.id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white">{c.username}</span>
                      <span className="text-slate-400 ml-2">Ticket #{c.id.slice(0, 6)}</span>
                      <span className="text-amber-400 font-bold ml-2">({c.issueType})</span>
                    </div>
                    {c.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleResolveComplaint(c.id, 'refunded')}
                          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Resolve & Refund
                        </button>
                        <button
                          onClick={() => handleResolveComplaint(c.id, 'rejected')}
                          className="px-3 py-1 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="p-2.5 bg-slate-900/60 rounded-xl text-slate-300">{c.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODULE: USERS (With Add User, Delete User & Impersonate Login) */}
      {activeTab === 'users' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">Registered Players & Accounts</h2>
              <span className="text-[11px] text-slate-400">Total Users: {users.length}</span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search username, phone..."
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none"
                />
              </div>
              <button
                onClick={() => setShowCreateUserModal(true)}
                className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Add User
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400">
                <tr>
                  <th className="py-3 px-3">Player</th>
                  <th className="py-3 px-3">Email & Phone</th>
                  <th className="py-3 px-3">Balance</th>
                  <th className="py-3 px-3">Games</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredUsers.map(u => (
                  <tr key={u.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-3 font-bold text-white flex items-center gap-2">
                      <img src={u.avatar} alt="av" className="w-6 h-6 rounded-full" />
                      <span>{u.username}</span>
                      {u.isAdmin && (
                        <span className="px-1.5 py-0.2 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded text-[9px] font-bold">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-400">
                      <div>{u.email}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{u.phone || 'No phone'}</div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-emerald-400">
                      {(u.balance || 0).toFixed(2)} ৳
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {u.matchesWon || 0} / {u.matchesPlayed || 0}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.isBanned ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                      }`}>
                        {u.isBanned ? 'Banned' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleImpersonateUser(u)}
                          title="Login as this user"
                          className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer transition"
                        >
                          <LogIn className="w-3.5 h-3.5" /> Login
                        </button>
                        <button
                          onClick={() => setBalanceModalUser(u)}
                          title="Adjust Balance"
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold text-[11px] cursor-pointer"
                        >
                          Adjust
                        </button>
                        <button
                          onClick={() => handleToggleBan(u)}
                          className={`px-2 py-1 rounded-lg font-bold text-[11px] cursor-pointer ${
                            u.isBanned ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {u.isBanned ? 'Unban' : 'Ban'}
                        </button>
                        <button
                          onClick={() => handleDeleteUser(u)}
                          title="Delete User"
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODULE: SETTINGS & CMS */}
      {activeTab === 'settings' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl w-full">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white">Platform Settings & Cashier Numbers</h2>
            {settings && (
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer shadow-lg"
              >
                Save All Settings
              </button>
            )}
          </div>
          {settings && (
            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Platform Commission Rate</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="0.5"
                    value={settings.commissionRate}
                    onChange={(e) => setSettings({ ...settings, commissionRate: parseFloat(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                  <span className="text-[10px] text-slate-500">e.g. 0.05 = 5% Platform Fee</span>
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Turn Time Limit (Seconds)</label>
                  <input
                    type="number"
                    min="10"
                    max="60"
                    value={settings.turnTimeLimit}
                    onChange={(e) => setSettings({ ...settings, turnTimeLimit: parseInt(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Minimum Deposit (BDT)</label>
                  <input
                    type="number"
                    min="10"
                    value={settings.minDeposit ?? 50}
                    onChange={(e) => setSettings({ ...settings, minDeposit: parseFloat(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Minimum Withdraw (BDT)</label>
                  <input
                    type="number"
                    min="10"
                    value={settings.minWithdraw ?? 100}
                    onChange={(e) => setSettings({ ...settings, minWithdraw: parseFloat(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Announcement Banner</label>
                <input
                  type="text"
                  value={settings.announcement || ''}
                  onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              {/* Dynamic Payment Methods Manager (Add / Delete / ON-OFF / Logo) */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black text-white">Payment Methods (Add / Delete / ON-OFF)</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Add, disable, or delete deposit/withdraw methods and upload custom logos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const list = Array.isArray(settings.paymentMethods) && settings.paymentMethods.length > 0
                        ? settings.paymentMethods
                        : [
                            { id: 'bkash', name: 'bKash', number: settings.paymentNumbers?.bKash || '', logo: settings.paymentLogos?.bKash || '', enabled: true },
                            { id: 'nagad', name: 'Nagad', number: settings.paymentNumbers?.Nagad || '', logo: settings.paymentLogos?.Nagad || '', enabled: true },
                            { id: 'rocket', name: 'Rocket', number: settings.paymentNumbers?.Rocket || '', logo: settings.paymentLogos?.Rocket || '', enabled: true }
                          ];
                      setSettings({
                        ...settings,
                        paymentMethods: [
                          ...list,
                          { id: `pm_${Date.now()}`, name: 'Upay', number: '01XXXXXXXXX', logo: '', enabled: true }
                        ]
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Method
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(Array.isArray(settings.paymentMethods) && settings.paymentMethods.length > 0
                    ? settings.paymentMethods
                    : [
                        { id: 'bkash', name: 'bKash', number: settings.paymentNumbers?.bKash || '', logo: settings.paymentLogos?.bKash || '', enabled: true },
                        { id: 'nagad', name: 'Nagad', number: settings.paymentNumbers?.Nagad || '', logo: settings.paymentLogos?.Nagad || '', enabled: true },
                        { id: 'rocket', name: 'Rocket', number: settings.paymentNumbers?.Rocket || '', logo: settings.paymentLogos?.Rocket || '', enabled: true }
                      ]
                  ).map((pm, idx, arr) => {
                    const updateList = (nextArr) => setSettings({ ...settings, paymentMethods: nextArr });
                    return (
                      <div key={pm.id || idx} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {pm.logo && (
                              <img src={pm.logo} alt={pm.name} className="w-7 h-7 rounded-lg object-contain bg-white p-0.5" />
                            )}
                            <input
                              type="text"
                              value={pm.name}
                              onChange={(e) => {
                                const next = [...arr];
                                next[idx] = { ...pm, name: e.target.value };
                                updateList(next);
                              }}
                              placeholder="Method Name"
                              className="w-28 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs"
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...arr];
                                next[idx] = { ...pm, enabled: pm.enabled === false ? true : false };
                                updateList(next);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                                pm.enabled !== false ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-rose-400'
                              }`}
                            >
                              {pm.enabled !== false ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => updateList(arr.filter((_, i) => i !== idx))}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 cursor-pointer"
                              title="Delete Method"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={pm.number || ''}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = { ...pm, number: e.target.value };
                              updateList(next);
                            }}
                            placeholder="Send Money Number"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono text-[11px]"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={pm.logo || ''}
                              onChange={(e) => {
                                const next = [...arr];
                                next[idx] = { ...pm, logo: e.target.value };
                                updateList(next);
                              }}
                              placeholder="Logo URL or upload"
                              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white text-[11px]"
                            />
                            <label className="px-2.5 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-bold text-[10px] cursor-pointer shrink-0">
                              Upload
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    const next = [...arr];
                                    next[idx] = { ...pm, logo: String(reader.result || '') };
                                    updateList(next);
                                  };
                                  reader.readAsDataURL(file);
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Game Status Control (On / Maintenance / Off) */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-purple-500/30 space-y-3">
                <div>
                  <h3 className="text-xs font-black text-purple-300">
                    Game Availability & Maintenance Control
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Set each game to Active (ON), Maintenance Mode, or Disabled (OFF).
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    { id: 'ludo', label: 'Ludo Pro' },
                    { id: 'chess', label: 'Chess Master' },
                    { id: 'carrom', label: 'Carrom Clash' },
                    { id: 'super_ace', label: 'Super Ace' },
                    { id: 'aviator', label: 'Aviator' },
                    { id: 'crazy777', label: 'Crazy 777' },
                    { id: 'fortune_gems', label: 'Fortune Gems 500' },
                    { id: 'jetx', label: 'JetX' },
                    { id: 'money_coming', label: 'Money Coming' }
                  ].map((g) => {
                    const currentStatus = settings.gameStatuses?.[g.id] || 'on';
                    return (
                      <div key={g.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="font-bold text-white">{g.label}</span>
                        <div className="flex items-center gap-1">
                          {[
                            { val: 'on', text: 'ON', cls: 'bg-emerald-500 text-slate-950 border-emerald-400' },
                            { val: 'maintenance', text: 'Maintenance', cls: 'bg-amber-500 text-slate-950 border-amber-400' },
                            { val: 'off', text: 'OFF', cls: 'bg-rose-500 text-white border-rose-400' }
                          ].map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => quickUpdateGameStatus(g.id, opt.val)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                currentStatus === opt.val
                                  ? opt.cls
                                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                              }`}
                            >
                              {opt.text}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Deposit Approval Mode */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">Require Admin Approval for Deposits</span>
                  <span className="text-[10px] text-slate-400">When enabled, user deposits stay Pending until approved by Admin.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, autoApproveDeposits: !(settings.autoApproveDeposits === true) })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${
                    settings.autoApproveDeposits !== true
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-amber-400'
                  }`}
                >
                  {settings.autoApproveDeposits !== true ? 'Admin Approval ON' : 'Auto-Approve ON'}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-4">
                <div>
                  <h3 className="text-xs font-black text-amber-400">
                    Win Rate per 100 BDT Wagered (Admin Win % Control)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Example: If set to 40%, a player wagering 100 BDT (e.g. 10x at 10 BDT) wins ~40 BDT across 2-3 wins.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Super Ace Win % */}
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Super Ace Win Rate (%)</span>
                      <span className="font-mono font-black text-amber-400">
                        {settings.casinoRtp?.superAceWinPercent ?? 65}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="95"
                      step="5"
                      value={settings.casinoRtp?.superAceWinPercent ?? 65}
                      onChange={(e) => setSettings({
                        ...settings,
                        casinoRtp: {
                          ...(settings.casinoRtp || {}),
                          superAceWinPercent: parseInt(e.target.value)
                        }
                      })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex items-center justify-between gap-1">
                      {[20, 40, 50, 65, 80].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setSettings({
                            ...settings,
                            casinoRtp: { ...(settings.casinoRtp || {}), superAceWinPercent: pct }
                          })}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer ${
                            (settings.casinoRtp?.superAceWinPercent ?? 65) === pct
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aviator Win % */}
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">Aviator Win Rate (%)</span>
                      <span className="font-mono font-black text-rose-400">
                        {settings.casinoRtp?.aviatorWinPercent ?? 65}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="95"
                      step="5"
                      value={settings.casinoRtp?.aviatorWinPercent ?? 65}
                      onChange={(e) => setSettings({
                        ...settings,
                        casinoRtp: {
                          ...(settings.casinoRtp || {}),
                          aviatorWinPercent: parseInt(e.target.value)
                        }
                      })}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                    <div className="flex items-center justify-between gap-1">
                      {[20, 40, 50, 65, 80].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setSettings({
                            ...settings,
                            casinoRtp: { ...(settings.casinoRtp || {}), aviatorWinPercent: pct }
                          })}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer ${
                            (settings.casinoRtp?.aviatorWinPercent ?? 65) === pct
                              ? 'bg-rose-500 text-white border-rose-400'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Additional Casino & Crash Games Win % */}
                  {[
                    { key: 'jetxWinPercent', label: 'JetX Win Rate (%)' },
                    { key: 'crazy777WinPercent', label: 'Crazy 777 Win Rate (%)' },
                    { key: 'fortuneGemsWinPercent', label: 'Fortune Gems 500 Win Rate (%)' },
                    { key: 'moneyComingWinPercent', label: 'Money Coming Win Rate (%)' }
                  ].map((item) => (
                    <div key={item.key} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{item.label}</span>
                        <span className="font-mono font-black text-amber-400">
                          {settings.casinoRtp?.[item.key] ?? 65}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="95"
                        step="5"
                        value={settings.casinoRtp?.[item.key] ?? 65}
                        onChange={(e) => setSettings({
                          ...settings,
                          casinoRtp: {
                            ...(settings.casinoRtp || {}),
                            [item.key]: parseInt(e.target.value)
                          }
                        })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <div className="flex items-center justify-between gap-1">
                        {[20, 40, 50, 65, 80].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setSettings({
                              ...settings,
                              casinoRtp: { ...(settings.casinoRtp || {}), [item.key]: pct }
                            })}
                            className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer ${
                              (settings.casinoRtp?.[item.key] ?? 65) === pct
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl shadow-lg transition cursor-pointer"
              >
                Save All Settings
              </button>

              {/* Database Backup & Restore */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-2">
                <h3 className="text-xs font-black text-cyan-400">User & Database Backup Protection</h3>
                <p className="text-[11px] text-slate-400">
                  Download a full JSON backup of all users, balances, and transactions, or restore from a saved file anytime.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="flex-1 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-bold text-xs cursor-pointer"
                  >
                    Download Backup (.json)
                  </button>
                  <label className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs text-center cursor-pointer">
                    Restore Backup
                    <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
                  </label>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* MODULE: HOME PAGE BANNERS */}
      {activeTab === 'banners' && settings && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-white">Home Page Banners</h2>
              <p className="text-[11px] text-slate-400">Upload custom banner images or edit text/links. Changes go live immediately.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const list = Array.isArray(settings.banners) ? [...settings.banners] : [];
                  list.push({
                    id: `banner-${Date.now()}`,
                    badge: 'NEW PROMO',
                    title: '50 BDT Free Signup Bonus!',
                    subtitle: 'Deposit & win big on BD999.live',
                    ctaText: 'Play Now',
                    ctaAction: 'play',
                    image: '',
                    enabled: true
                  });
                  setSettings({ ...settings, banners: list });
                }}
                className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Banner
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch('/api/admin/settings', {
                      method: 'PUT',
                      body: JSON.stringify({ banners: settings.banners || [] })
                    });
                    setMsg('Banners saved successfully and live on site!');
                    setTimeout(() => setMsg(''), 3500);
                    fetchAllData();
                  } catch (err) {
                    alert(err.message || 'Failed to save banners');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
              >
                Save Banners
              </button>
            </div>
          </div>

          {(!settings.banners || settings.banners.length === 0) ? (
            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center text-slate-400">
              Currently showing default premium promo slides. Click <strong>+ Add Banner</strong> above to upload your own custom banners!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {settings.banners.map((b, idx) => (
                <div key={b.id || idx} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-amber-400">Banner #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...settings.banners];
                          next[idx] = { ...b, enabled: b.enabled === false };
                          setSettings({ ...settings, banners: next });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                          b.enabled !== false ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {b.enabled !== false ? 'Active' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = settings.banners.filter((_, i) => i !== idx);
                          setSettings({ ...settings, banners: next });
                        }}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Image Preview & Upload */}
                  <div className="space-y-2">
                    {b.image && (
                      <div className="relative h-28 w-full rounded-xl overflow-hidden border border-slate-700">
                        <img src={b.image} alt="Banner Preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer shrink-0">
                        Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              const img = new Image();
                              img.onload = () => {
                                const canvas = document.createElement('canvas');
                                const maxW = 1200;
                                const scale = Math.min(1, maxW / img.width);
                                canvas.width = Math.round(img.width * scale);
                                canvas.height = Math.round(img.height * scale);
                                const ctx = canvas.getContext('2d');
                                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                const compressed = canvas.toDataURL('image/jpeg', 0.85);
                                const next = [...settings.banners];
                                next[idx] = { ...b, image: compressed };
                                setSettings({ ...settings, banners: next });
                              };
                              img.src = ev.target.result;
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Or paste image URL..."
                        value={b.image || ''}
                        onChange={(e) => {
                          const next = [...settings.banners];
                          next[idx] = { ...b, image: e.target.value };
                          setSettings({ ...settings, banners: next });
                        }}
                        className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white text-[11px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Badge (e.g. MEGA OFFER)"
                      value={b.badge || ''}
                      onChange={(e) => {
                        const next = [...settings.banners];
                        next[idx] = { ...b, badge: e.target.value };
                        setSettings({ ...settings, banners: next });
                      }}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                    <select
                      value={b.ctaAction || 'play'}
                      onChange={(e) => {
                        const next = [...settings.banners];
                        next[idx] = { ...b, ctaAction: e.target.value };
                        setSettings({ ...settings, banners: next });
                      }}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="deposit">Action: Deposit</option>
                      <option value="tournament">Action: Tournaments</option>
                      <option value="refer">Action: Refer & Earn</option>
                      <option value="play">Action: Games Lobby</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    placeholder="Banner Title"
                    value={b.title || ''}
                    onChange={(e) => {
                      const next = [...settings.banners];
                      next[idx] = { ...b, title: e.target.value };
                      setSettings({ ...settings, banners: next });
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />

                  <input
                    type="text"
                    placeholder="Banner Subtitle (optional)"
                    value={b.subtitle || ''}
                    onChange={(e) => {
                      const next = [...settings.banners];
                      next[idx] = { ...b, subtitle: e.target.value };
                      setSettings({ ...settings, banners: next });
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODULE: FRAUD DETECTION */}
      {activeTab === 'fraud' && fraudReport && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Automated Anti-Cheat & Multi-Account Scan</h2>
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
              fraudReport.status === 'CLEAN' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
            }`}>
              {fraudReport.status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
              <span className="font-bold text-white block mb-2">High Win-Streak Anomalies</span>
              {(!fraudReport.highStreakAlerts || fraudReport.highStreakAlerts.length === 0) ? (
                <div className="text-slate-500">No abnormal win rates detected.</div>
              ) : (
                fraudReport.highStreakAlerts.map((a, idx) => (
                  <div key={idx} className="p-2 rounded bg-rose-500/10 text-rose-300 font-mono mb-1">
                    {a.username}: {a.won}/{a.played} matches won
                  </div>
                ))
              )}
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
              <span className="font-bold text-white block mb-2">Duplicate Mobile Numbers</span>
              {(!fraudReport.duplicatePhoneAlerts || fraudReport.duplicatePhoneAlerts.length === 0) ? (
                <div className="text-slate-500">No multi-account phone duplicates found.</div>
              ) : (
                fraudReport.duplicatePhoneAlerts.map((d, idx) => (
                  <div key={idx} className="p-2 rounded bg-amber-500/10 text-amber-300 font-mono mb-1">
                    {d.phone} shared by {d.users.join(', ')}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Adjust Balance Modal */}
      {balanceModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-base font-bold text-white mb-2">Adjust Balance</h3>
            <p className="text-xs text-slate-400 mb-4">
              Player: <strong className="text-white">{balanceModalUser.username}</strong>
            </p>
            <form onSubmit={handleAdjustBalance} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Amount (+ to credit, - to debit)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="+100 or -50"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBalanceModalUser(null)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" /> Create New User
              </h3>
              <button
                onClick={() => setShowCreateUserModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Username:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. player10"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Email:</label>
                <input
                  type="email"
                  required
                  placeholder="player@email.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Mobile Number (bKash/Nagad):</label>
                <input
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Password:</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Initial Balance (BDT):</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newBalance}
                    onChange={(e) => setNewBalance(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isAdminCheckbox"
                  checked={newIsAdmin}
                  onChange={(e) => setNewIsAdmin(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-800 text-amber-500 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="isAdminCheckbox" className="text-slate-300 cursor-pointer">
                  Grant Admin Permission (Is Admin)
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUserLoading}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shadow-lg transition cursor-pointer"
                >
                  {createUserLoading ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}