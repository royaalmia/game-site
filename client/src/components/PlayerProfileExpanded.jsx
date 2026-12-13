import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { sound } from '../utils/sound';
import {
  ArrowLeft, User, ArrowDownRight, ArrowUpRight, History,
  Headphones, ChevronRight, Volume2, LogOut, CheckCircle2, AlertTriangle
} from 'lucide-react';

export default function PlayerProfileExpanded({
  user,
  initialSection = 'menu',
  onSectionChange,
  onBack,
  onLogout,
  onUserUpdate,
  onOpenWallet,
  onOpenDisputes
}) {
  // 'menu' | 'myprofile' | 'history'
  const [section, setSectionState] = useState(initialSection || 'menu');

  useEffect(() => {
    setSectionState(initialSection || 'menu');
  }, [initialSection]);

  const setSection = (next) => {
    setSectionState(next);
    if (onSectionChange) onSectionChange(next);
  };
  const [historyTab, setHistoryTab] = useState('transactions'); // 'transactions' | 'matches'
  const [historyData, setHistoryData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  // My Profile fields
  const [fullName, setFullName] = useState(user?.fullName || user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [altPhone, setAltPhone] = useState(user?.altPhone || '');
  const [dob, setDob] = useState(user?.dob || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);

  const [soundOn, setSoundOn] = useState(sound.enabled !== false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const playerId = user?.id ? `BD999-${user.id.slice(0, 6).toUpperCase()}` : 'BD999-849201';

  useEffect(() => {
    setFullName(user?.fullName || user?.username || '');
    setPhone(user?.phone || '');
    setAltPhone(user?.altPhone || '');
    setDob(user?.dob || '');
    setAddress(user?.address || '');
  }, [user?.fullName, user?.username, user?.phone, user?.altPhone, user?.dob, user?.address]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const [matchRes, trxRes] = await Promise.all([
        apiFetch('/api/matches/my-history').catch(() => ({ matches: [] })),
        apiFetch('/api/wallet/transactions').catch(() => ({ transactions: [] }))
      ]);
      setHistoryData(matchRes);
      setTransactions(trxRes.transactions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (section === 'history') {
      fetchHistory();
    }
  }, [section]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMsg('');
    setErrMsg('');
    setSaving(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, altPhone, dob, address })
      });
      setMsg('Profile details saved successfully!');
      if (onUserUpdate) onUserUpdate();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setErrMsg(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 pb-28 space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => (section === 'menu' ? onBack() : setSection('menu'))}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> {section === 'menu' ? 'Home' : 'Back to Profile'}
        </button>

        <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
          {section === 'myprofile' ? 'My Profile' : section === 'history' ? 'History' : 'Player Profile'}
        </span>
      </div>

      {msg && (
        <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {errMsg && (
        <div className="p-2.5 bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5">
          <AlertTriangle className="w-4 h-4" /> {errMsg}
        </div>
      )}

      {/* Profile Identity Summary Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4.5 shadow-xl flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center shadow-lg shrink-0">
          <span className="text-lg font-black text-amber-400 tracking-tight">
            {(user?.username || 'PL').slice(0, 2).toUpperCase()}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-base font-black text-white truncate">{user?.fullName || user?.username}</h2>
          <span className="font-mono text-[11px] text-amber-400 font-bold block">{playerId}</span>
          <span className="text-[11px] text-slate-400 block truncate">{user?.email}</span>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[10px] text-slate-400 block uppercase font-bold">Balance</span>
          <span className="font-mono text-base font-black text-emerald-400">
            {(user?.balance || 0).toFixed(2)} BDT
          </span>
        </div>
      </div>

      {/* SECTION 1: CARD-TYPE MENU */}
      {section === 'menu' && (
        <div className="space-y-2.5">
          {/* Card 1: My Profile */}
          <button
            onClick={() => setSection('myprofile')}
            className="w-full p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl flex items-center justify-between text-left transition cursor-pointer shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-black text-white block">My Profile</span>
                <span className="text-[11px] text-slate-400">Name, Email, Phone, Date of Birth &amp; Address</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>

          {/* Card 2: Recharge */}
          <button
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
            className="w-full p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl flex items-center justify-between text-left transition cursor-pointer shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <ArrowDownRight className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-black text-white block">Recharge</span>
                <span className="text-[11px] text-slate-400">Deposit funds via bKash, Nagad or Rocket</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>

          {/* Card 3: Withdraws */}
          <button
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'withdraw' })}
            className="w-full p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl flex items-center justify-between text-left transition cursor-pointer shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-black text-white block">Withdraws</span>
                <span className="text-[11px] text-slate-400">Cash out winnings (15–45 min processing)</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>

          {/* Card 4: History */}
          <button
            onClick={() => setSection('history')}
            className="w-full p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl flex items-center justify-between text-left transition cursor-pointer shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-black text-white block">History</span>
                <span className="text-[11px] text-slate-400">Transactions, deposits, withdrawals &amp; matches</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>

          {/* Card 5: 24/7 Support */}
          <button
            onClick={onOpenDisputes}
            className="w-full p-4 bg-slate-900 hover:bg-slate-800/80 border border-purple-500/30 rounded-2xl flex items-center justify-between text-left transition cursor-pointer shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-black text-white block">24/7 Customer Support</span>
                <span className="text-[11px] text-slate-400">Submit support tickets or match disputes</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>

          {/* Sound Toggle */}
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-amber-400" /> Game Sound Effects
            </span>
            <button
              onClick={() => {
                sound.enabled = !soundOn;
                setSoundOn(!soundOn);
              }}
              className={`px-3 py-1 rounded-xl font-bold cursor-pointer ${
                soundOn ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {soundOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Logout Button inside Profile */}
          <button
            onClick={onLogout}
            className="w-full py-3.5 bg-rose-600/15 hover:bg-rose-600/25 text-rose-400 border border-rose-500/30 rounded-2xl font-black text-xs transition cursor-pointer flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      )}

      {/* SECTION 2: MY PROFILE (Name, Email, Phone, DOB, Address) */}
      {section === 'myprofile' && (
        <form onSubmit={handleSaveProfile} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3.5 text-xs shadow-xl">
          <h3 className="text-sm font-black text-white">Personal Information</h3>

          <div>
            <label className="text-slate-400 font-semibold block mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-slate-400 font-semibold block mb-1">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="text-slate-400 font-semibold block mb-1">Primary Phone Number (Default)</label>
            <input
              type="tel"
              value={phone}
              disabled
              className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-300 font-mono cursor-not-allowed"
            />
            <span className="text-[10px] text-slate-500 mt-0.5 block">Registered number used by default for Deposit & Withdraw.</span>
          </div>

          <div>
            <label className="text-slate-400 font-semibold block mb-1">Alternative Number (Optional)</label>
            <input
              type="tel"
              value={altPhone}
              onChange={(e) => setAltPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-amber-500"
            />
            <span className="text-[10px] text-slate-500 mt-0.5 block">If added, you can choose between both numbers on Deposit & Withdraw.</span>
          </div>

          <div>
            <label className="text-slate-400 font-semibold block mb-1">Date of Birth</label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-slate-400 font-semibold block mb-1">Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter your city / address"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}

      {/* SECTION 3: HISTORY (Transactions & Matches) */}
      {section === 'history' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 p-1 bg-slate-900 border border-slate-800 rounded-2xl text-xs font-bold gap-1">
            <button
              onClick={() => setHistoryTab('transactions')}
              className={`py-2 rounded-xl transition cursor-pointer ${
                historyTab === 'transactions' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Transactions
            </button>
            <button
              onClick={() => setHistoryTab('matches')}
              className={`py-2 rounded-xl transition cursor-pointer ${
                historyTab === 'matches' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Matches
            </button>
          </div>

          {historyTab === 'transactions' && (
            <div className="space-y-2.5">
              {loading ? (
                <div className="text-center py-10 text-slate-500 text-xs">Loading transactions...</div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-2xl">
                  No transactions recorded yet.
                </div>
              ) : (
                transactions.map((t) => {
                  const isCredit = ['deposit', 'match_win', 'casino_win', 'referral_bonus', 'daily_bonus'].includes(t.type);
                  return (
                    <div key={t.id} className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isCredit ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                        }`}>
                          {isCredit ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <span className="font-bold text-white capitalize block">
                            {t.type.replace(/_/g, ' ')} {t.paymentMethod ? `(${t.paymentMethod})` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 block truncate max-w-[175px]">
                            {t.trxId ? `TrxID: ${t.trxId}` : t.accountNo ? `Acct: ${t.accountNo}` : t.note}
                          </span>
                          <span className="text-[9px] text-slate-500 font-mono">
                            {new Date(t.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`font-mono font-black block ${isCredit ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isCredit ? '+' : '-'}{(t.amount || 0).toFixed(2)} BDT
                        </span>
                        <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                          t.status === 'approved' || t.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400' :
                          t.status === 'rejected' ? 'bg-rose-500/20 text-rose-400' :
                          'bg-amber-500/20 text-amber-400'
                        }`}>
                          {t.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {historyTab === 'matches' && (
            <div className="space-y-2.5">
              {loading ? (
                <div className="text-center py-10 text-slate-500 text-xs">Loading matches...</div>
              ) : !historyData?.matches?.length ? (
                <div className="text-center py-12 text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-2xl">
                  No matches played yet.
                </div>
              ) : (
                historyData.matches.map(m => {
                  const isWon = m.winnerUserId === user?.id;
                  const net = isWon ? `+${(m.winnerPayout - m.stake).toFixed(0)}` : `-${m.stake}`;

                  return (
                    <div key={m.id} className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="font-black text-white uppercase">{m.gameType}</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded font-bold bg-slate-800 text-slate-400">
                            {m.mode}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono block">
                          Stake: {m.stake} BDT • {new Date(m.startedAt || m.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase inline-block mb-0.5 ${
                          isWon ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {isWon ? 'WON' : 'LOST'}
                        </span>
                        <span className={`font-mono font-bold block text-xs ${isWon ? 'text-emerald-400' : 'text-slate-400'}`}>
                          {net} BDT
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
