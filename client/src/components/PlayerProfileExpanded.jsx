import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { sound } from '../utils/sound';
import { 
  Copy, Check, ArrowLeft, Volume2, Shield, Headphones, ChevronRight, ArrowDownRight, ArrowUpRight, Sparkles 
} from 'lucide-react';

export default function PlayerProfileExpanded({ 
  user, 
  onBack, 
  onLogout,
  onUserUpdate,
  onOpenDisputes 
}) {
  const [activeTab, setActiveTab] = useState('stats'); // 'stats' | 'transactions' | 'history' | 'settings'
  const [historyData, setHistoryData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [withdrawMethod, setWithdrawMethod] = useState(user?.withdrawMethod || 'bKash');
  const [withdrawNumber, setWithdrawNumber] = useState(user?.withdrawNumber || '');
  const [savingWithdraw, setSavingWithdraw] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const playerId = user?.id ? `BD999-${user.id.slice(0, 6).toUpperCase()}` : 'BD999-849201';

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
    fetchHistory();
  }, []);

  const copyReferral = () => {
    if (!user?.referralCode) return;
    const inviteUrl = `${window.location.origin}?ref=${user.referralCode}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveWithdrawAccount = async (e) => {
    e.preventDefault();
    setMsg('');
    setErrMsg('');
    setSavingWithdraw(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ withdrawMethod, withdrawNumber })
      });
      setMsg('Default withdrawal account saved!');
      if (onUserUpdate) onUserUpdate();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setErrMsg(err.message || 'Failed to save withdrawal number.');
    } finally {
      setSavingWithdraw(false);
    }
  };

  const winRate = user?.matchesPlayed > 0 
    ? ((user.matchesWon || 0) / user.matchesPlayed * 100).toFixed(0) 
    : '0';

  const userLevel = Math.max(1, Math.floor((user?.matchesPlayed || 0) / 5) + 1);
  const xpPercent = Math.min(100, (((user?.matchesPlayed || 0) % 5) / 5) * 100);

  return (
    <div className="max-w-md mx-auto px-4 pb-24 space-y-4">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Home
        </button>

        <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Player Profile</span>
      </div>

      {msg && (
        <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold rounded-xl text-center">
          {msg}
        </div>
      )}
      {errMsg && (
        <div className="p-2.5 bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold rounded-xl text-center">
          {errMsg}
        </div>
      )}

      {/* Profile Identity Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center shadow-lg">
              <span className="text-lg font-black text-amber-400 tracking-tight">
                {(user?.username || 'PL').slice(0, 2).toUpperCase()}
              </span>
            </div>
            <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-md bg-amber-500 text-slate-950 font-black text-[9px] shadow">
              LVL {userLevel}
            </span>
          </div>

          <div className="flex-1">
            <h2 className="text-base font-black text-white">{user?.username}</h2>
            <span className="font-mono text-[11px] text-amber-400 font-bold block">{playerId}</span>
            <span className="text-[10px] text-slate-400 block">{user?.email}</span>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block">Wallet</span>
            <span className="font-mono text-base font-black text-emerald-400">
              {(user?.balance || 0).toFixed(2)} BDT
            </span>
          </div>
        </div>

        {/* Level XP Bar */}
        <div className="mt-4 pt-3 border-t border-slate-800">
          <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1">
            <span>Level {userLevel} Veteran</span>
            <span className="font-bold text-amber-400">{xpPercent.toFixed(0)}% to Level {userLevel + 1}</span>
          </div>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-amber-500 to-orange-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 24/7 Customer Support & Disputes Card */}
      <div 
        onClick={onOpenDisputes}
        className="bg-gradient-to-r from-purple-950/70 via-slate-900 to-slate-950 border border-purple-500/30 hover:border-purple-500/60 p-4 rounded-3xl flex items-center justify-between cursor-pointer shadow-lg transition transform active:scale-98"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center shadow-inner">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <span className="font-black text-white text-xs block">24/7 Customer Support & Help</span>
            <span className="text-[11px] text-purple-300 block">Click here to submit deposits, issues or disputes</span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-purple-400 shrink-0" />
      </div>

      {/* 4 Tabs: Stats | Transactions | Matches | Settings */}
      <div className="grid grid-cols-4 p-1.5 bg-slate-900 border border-slate-800 rounded-2xl text-[11px] font-bold gap-1">
        {[
          { id: 'stats', label: 'Stats' },
          { id: 'transactions', label: 'Transactions' },
          { id: 'history', label: 'Matches' },
          { id: 'settings', label: 'Settings' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-2 rounded-xl transition cursor-pointer ${
              activeTab === tab.id ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & STATS */}
      {activeTab === 'stats' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
              <span className="text-[10px] text-slate-400 block mb-0.5">Win Rate</span>
              <span className="font-mono text-base font-black text-cyan-400">{winRate}%</span>
            </div>
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
              <span className="text-[10px] text-slate-400 block mb-0.5">Matches Won</span>
              <span className="font-mono text-base font-black text-emerald-400">{user?.matchesWon || 0}</span>
            </div>
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl">
              <span className="text-[10px] text-slate-400 block mb-0.5">Total Winnings</span>
              <span className="font-mono text-base font-black text-amber-400">
                {(user?.totalWon || 0).toFixed(0)} BDT
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveWithdrawAccount} className="p-4 bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <div>
              <span className="text-xs font-bold text-white block">Default Withdrawal Account</span>
              <span className="text-[11px] text-slate-400 block">
                Set your preferred mobile wallet number. Withdrawals will default to this number.
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['bKash', 'Nagad', 'Rocket'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setWithdrawMethod(m)}
                  className={`py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    withdrawMethod === m
                      ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="01XXXXXXXXX"
                value={withdrawNumber}
                onChange={(e) => setWithdrawNumber(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={savingWithdraw}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition cursor-pointer disabled:opacity-50"
              >
                {savingWithdraw ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Refer Friends (Earn 10 BDT Bonus)</span>
              <span className="text-[11px] font-mono text-amber-400">{user?.referralCode}</span>
            </div>
            <button
              onClick={copyReferral}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center gap-1 shadow-md cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Copied' : 'Copy Link'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSACTION HISTORY */}
      {activeTab === 'transactions' && (
        <div className="space-y-2.5">
          {loading ? (
            <div className="text-center py-10 text-slate-500 text-xs">Loading transactions...</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-2xl">
              No transactions recorded yet.
            </div>
          ) : (
            transactions.map((t) => {
              const isCredit = ['deposit', 'match_win', 'casino_win', 'referral_bonus'].includes(t.type);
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
                      t.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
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

      {/* TAB 3: MATCH HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-2.5">
          {!historyData?.matches?.length ? (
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

      {/* TAB 4: ACCOUNT SETTINGS & SECURITY */}
      {activeTab === 'settings' && (
        <div className="space-y-4 text-xs">
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-amber-400" /> Sound Effects & Audio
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
              {soundOn ? 'Enabled' : 'Muted'}
            </button>
          </div>

          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl space-y-1">
            <span className="font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" /> Account Security
            </span>
            <span className="text-[11px] text-slate-400 block">Device: Web & Mobile Browser Session</span>
            <span className="text-[10px] text-emerald-400 font-mono">Encrypted JWT Session Active</span>
          </div>

          <div 
            onClick={onOpenDisputes}
            className="p-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl flex items-center justify-between cursor-pointer transition"
          >
            <span className="font-bold text-white flex items-center gap-2">
              <Headphones className="w-4 h-4 text-purple-400" /> 24/7 Customer Support & Help
            </span>
            <span className="text-[11px] text-purple-400 font-bold">Open &rarr;</span>
          </div>

          <button
            onClick={onLogout}
            className="w-full py-3 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-600/30 rounded-2xl font-black text-xs transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
