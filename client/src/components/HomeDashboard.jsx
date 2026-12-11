import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/sound';
import { apiFetch } from '../utils/api';
import HomeSlider from './HomeSlider';
import {
  Sparkles, Users, Flame, Gift, ShieldCheck, Bot,
  ArrowDownRight, ArrowUpRight, LogIn, Plus, Play, Key, Award, Zap
} from 'lucide-react';

const RECENT_WINNERS = [
  { name: 'Tanvir', game: 'Aviator', amount: 1450 },
  { name: 'Sakib', game: 'Super Ace', amount: 880 },
  { name: 'Rakibul', game: 'Ludo 1v1', amount: 190 },
  { name: 'Ashik', game: 'Ludo 4-Player', amount: 475 },
  { name: 'Farhan', game: 'Chess 1v1', amount: 950 },
  { name: 'Mehedi', game: 'Carrom 1v1', amount: 380 }
];

function GameArtwork({ id }) {
  if (id === 'aviator') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#1b0812] via-[#2c0b18] to-[#0a0c14] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <defs>
            <linearGradient id="avCurve" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#e11d48" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#e11d48" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path d="M10,95 Q95,90 175,28 L175,95 Z" fill="url(#avCurve)" />
          <path d="M10,95 Q95,90 175,28" fill="none" stroke="#f43f5e" strokeWidth="3.5" strokeLinecap="round" />
          {/* Red Spribe-style plane */}
          <g transform="translate(168,26) rotate(-18)">
            <ellipse cx="0" cy="0" rx="18" ry="5.5" fill="#e11d48" />
            <path d="M-4,-4 L4,-14 L10,-4 Z" fill="#fb7185" />
            <path d="M-16,0 L-22,-8 L-12,-2 Z" fill="#be123c" />
            <circle cx="8" cy="-1" r="2.2" fill="#ffe4e6" />
          </g>
          <text x="16" y="34" fill="#ffffff" fontSize="19" fontWeight="900" fontFamily="monospace">4.82x</text>
        </svg>
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-black tracking-wider shadow">
          LIVE CRASH
        </span>
      </div>
    );
  }

  if (id === 'super_ace') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#0b2e22] via-[#0e3f2d] to-[#091318] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          {/* Fan of 3 playing cards */}
          <g transform="translate(65,24) rotate(-14)">
            <rect width="38" height="54" rx="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
            <text x="7" y="20" fill="#1e293b" fontSize="13" fontWeight="900">K♠</text>
          </g>
          <g transform="translate(115,18) rotate(14)">
            <rect width="38" height="54" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
            <text x="7" y="20" fill="#dc2626" fontSize="13" fontWeight="900">Q♥</text>
          </g>
          <g transform="translate(90,14)">
            <rect width="42" height="60" rx="7" fill="url(#goldCard)" stroke="#fde047" strokeWidth="2.5" />
            <text x="8" y="22" fill="#451a03" fontSize="15" fontWeight="900">A♠</text>
            <text x="13" y="45" fill="#451a03" fontSize="18" fontWeight="900">★</text>
          </g>
          <defs>
            <linearGradient id="goldCard" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
        </svg>
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-black tracking-wider shadow">
          HOT SLOTS
        </span>
      </div>
    );
  }

  if (id === 'ludo') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#1f1638] via-[#17213a] to-[#0b101d] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <g transform="translate(72,17)">
            <rect width="76" height="76" rx="10" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            <rect x="4" y="4" width="30" height="30" rx="5" fill="#ef4444" />
            <rect x="42" y="4" width="30" height="30" rx="5" fill="#22c55e" />
            <rect x="4" y="42" width="30" height="30" rx="5" fill="#3b82f6" />
            <rect x="42" y="42" width="30" height="30" rx="5" fill="#eab308" />
            <polygon points="38,28 48,38 38,48 28,38" fill="#ffffff" />
          </g>
          {/* 3D Dice */}
          <g transform="translate(152,58) rotate(12)">
            <rect width="26" height="26" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx="8" cy="8" r="2.2" fill="#0f172a" />
            <circle cx="18" cy="8" r="2.2" fill="#0f172a" />
            <circle cx="8" cy="18" r="2.2" fill="#0f172a" />
            <circle cx="18" cy="18" r="2.2" fill="#0f172a" />
            <circle cx="13" cy="13" r="2.2" fill="#ef4444" />
          </g>
        </svg>
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-blue-600 text-white text-[9px] font-black tracking-wider shadow">
          POPULAR
        </span>
      </div>
    );
  }

  if (id === 'chess') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#0e1f38] via-[#13294b] to-[#090d16] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          {/* Checkerboard base */}
          <g transform="translate(65,18)">
            <rect width="90" height="74" rx="8" fill="#1e293b" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="2" />
            <rect x="6" y="6" width="26" height="20" fill="#334155" />
            <rect x="58" y="6" width="26" height="20" fill="#334155" />
            <rect x="32" y="26" width="26" height="20" fill="#334155" />
            <rect x="6" y="46" width="26" height="20" fill="#334155" />
            <rect x="58" y="46" width="26" height="20" fill="#334155" />
          </g>
          {/* Crown / King */}
          <text x="110" y="68" textAnchor="middle" fill="#facc15" fontSize="42" fontWeight="900">♔</text>
        </svg>
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-cyan-500 text-slate-950 text-[9px] font-black tracking-wider shadow">
          STRATEGY
        </span>
      </div>
    );
  }

  // Carrom
  return (
    <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#2a1b0e] via-[#3a2412] to-[#0f131b] flex items-center justify-center">
      <svg viewBox="0 0 220 110" className="w-full h-full">
        <rect x="64" y="14" width="92" height="82" rx="10" fill="#eab676" stroke="#78350f" strokeWidth="4" />
        <circle cx="72" cy="22" r="4.5" fill="#0f172a" />
        <circle cx="148" cy="22" r="4.5" fill="#0f172a" />
        <circle cx="72" cy="88" r="4.5" fill="#0f172a" />
        <circle cx="148" cy="88" r="4.5" fill="#0f172a" />
        <circle cx="110" cy="55" r="16" fill="none" stroke="#991b1b" strokeWidth="1.5" />
        <circle cx="110" cy="55" r="6" fill="#dc2626" />
        <circle cx="96" cy="55" r="5" fill="#1e293b" />
        <circle cx="124" cy="55" r="5" fill="#f8fafc" />
        <circle cx="110" cy="79" r="6" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
      </svg>
      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-[9px] font-black tracking-wider shadow">
        CLASSIC
      </span>
    </div>
  );
}

const GAME_CATALOG = [
  { id: 'aviator', title: 'Aviator', category: 'crash', provider: 'Spribe Style', range: '10 – 10,000 BDT' },
  { id: 'super_ace', title: 'Super Ace', category: 'slots', provider: 'JILI Style', range: '5 – 1,000 BDT' },
  { id: 'ludo', title: 'Ludo Pro', category: 'board', provider: 'BD999 Arena', range: '20 – 1,000 BDT' },
  { id: 'chess', title: 'Chess Master', category: 'board', provider: 'BD999 Arena', range: '20 – 1,000 BDT' },
  { id: 'carrom', title: 'Carrom Clash', category: 'board', provider: 'BD999 Arena', range: '20 – 1,000 BDT' }
];

export default function HomeDashboard({
  currentUser,
  friends = [],
  onlineUserIds = [],
  gameStatuses = { ludo: 'on', chess: 'on', carrom: 'on', super_ace: 'on', aviator: 'on' },
  onSelectGame,
  onOpenWallet,
  onOpenAuth,
  onOpenTournaments,
  onSelectTab,
  onInviteFriend,
  onStartPractice,
  onJoinRoomCode
}) {
  const [dailyClaimed, setDailyClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [category, setCategory] = useState('all');

  const handleClaimDaily = async () => {
    if (!currentUser) return onOpenAuth();
    if (dailyClaimed || claiming) return;

    setClaiming(true);
    try {
      const res = await apiFetch('/api/wallet/claim-daily', { method: 'POST' });
      sound.playWin();
      confetti({ particleCount: 70, spread: 60 });
      setDailyClaimed(true);
      if (currentUser && res.user) {
        currentUser.balance = res.user.balance;
      }
    } catch (err) {
      alert(err.message);
      setDailyClaimed(true);
    } finally {
      setClaiming(false);
    }
  };

  const handleGameClick = (gameId) => {
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    onSelectGame(gameId);
  };

  const handleRoomCodeSubmit = (e) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (!roomCode.trim()) return;
    if (onJoinRoomCode) {
      onJoinRoomCode(roomCode.trim().toUpperCase());
    } else {
      onSelectGame('ludo');
    }
  };

  const onlineFriends = friends.filter(f => onlineUserIds.includes(f.id));
  const statusOf = (id) => gameStatuses?.[id] || 'on';

  const visibleGames = GAME_CATALOG.filter(g => {
    if (statusOf(g.id) === 'off') return false;
    if (category === 'all') return true;
    return g.category === category;
  });

  return (
    <div className="max-w-lg mx-auto px-3.5 pb-28 space-y-4 font-sans">
      {/* 1. Live Winners Rolling Ticker */}
      <div className="bg-[#141928] border border-slate-800/90 rounded-2xl px-3 py-2 flex items-center gap-2.5 text-xs overflow-hidden shadow-lg relative">
        <div className="flex items-center gap-1.5 shrink-0 z-10 bg-[#141928] pr-2 border-r border-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-amber-400 font-black text-[11px] shrink-0 uppercase tracking-wide">Live Wins</span>
        </div>

        <div className="overflow-hidden flex-1 relative whitespace-nowrap">
          <div className="animate-marquee flex items-center gap-6">
            {[...RECENT_WINNERS, ...RECENT_WINNERS].map((w, idx) => (
              <div key={idx} className="inline-flex items-center gap-1.5 shrink-0 text-xs">
                <span className="text-white font-bold">{w.name}</span>
                <span className="text-slate-400 text-[11px]">({w.game})</span>
                <span className="text-emerald-400 font-mono font-black">+{w.amount} BDT</span>
                <span className="text-slate-600 mx-1">•</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Top User Wallet Card or Guest Hero */}
      {currentUser ? (
        <div className="rounded-3xl p-4 bg-[#141928] border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center font-black text-blue-400 text-xs">
                {(currentUser.username || 'PL').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Welcome back</span>
                <span className="font-bold text-sm text-white tracking-wide">{currentUser.username}</span>
              </div>
            </div>

            <button
              onClick={handleClaimDaily}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                dailyClaimed
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              {dailyClaimed ? 'Claimed' : 'Daily Bonus'}
            </button>
          </div>

          <div className="p-3 bg-[#090d16] rounded-2xl border border-slate-800/80 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                Main Wallet
              </span>
              <span className="text-xl font-black text-emerald-400 font-mono tracking-tight">
                {(currentUser.balance || 0).toFixed(2)} BDT
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenWallet({ tab: 'deposit' })}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md flex items-center gap-1 transition cursor-pointer"
              >
                <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5]" />
                Deposit
              </button>

              <button
                onClick={() => onOpenWallet({ tab: 'withdraw' })}
                className="px-3 py-2 rounded-xl bg-[#1c2438] hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center gap-1 transition cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5] text-amber-400" />
                Withdraw
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative rounded-3xl p-5 bg-gradient-to-br from-[#141d38] via-[#141928] to-[#090d16] border border-blue-500/30 shadow-2xl overflow-hidden space-y-3">
          <div className="relative z-10 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              BD999.LIVE • Casino &amp; Skill Arena
            </div>

            <h2 className="text-xl font-black text-white leading-tight">
              Play Aviator, Super Ace, Ludo &amp; More
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Instant bKash, Nagad &amp; Rocket deposits with fast 15–45 min withdrawals.
            </p>

            <div className="pt-1 flex items-center gap-2.5">
              <button
                onClick={() => onOpenAuth('login')}
                className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-2xl shadow-xl transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-4 h-4" /> Log In
              </button>

              <button
                onClick={() => onOpenAuth('register')}
                className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs rounded-2xl shadow-xl transition cursor-pointer"
              >
                Sign Up
              </button>

              <button
                onClick={onStartPractice}
                title="Practice Mode"
                className="px-3.5 py-3 bg-[#1c2438] hover:bg-slate-700 text-cyan-400 rounded-2xl border border-slate-700 flex items-center justify-center text-xs font-bold gap-1 transition cursor-pointer"
              >
                <Bot className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Promotional Carousel Slider */}
      <HomeSlider
        currentUser={currentUser}
        onOpenWallet={onOpenWallet}
        onOpenTournaments={onOpenTournaments}
        onOpenAuth={onOpenAuth}
        onSelectAction={(action) => {
          if (action === 'games') onSelectGame('ludo');
          if (action === 'profile' && onSelectTab) onSelectTab('profile');
        }}
      />

      {/* 4. Odds96-style Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { id: 'all', label: 'All Games' },
          { id: 'crash', label: 'Crash' },
          { id: 'slots', label: 'Slots' },
          { id: 'board', label: 'Board Games' }
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              category === cat.id
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'bg-[#141928] text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* 5. Odds96-style Visual Game Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-400" /> Top Games
          </span>
          <span className="text-[10px] text-slate-400">{visibleGames.length} Available</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {visibleGames.map(g => {
            const st = statusOf(g.id);
            const isMaint = st === 'maintenance';
            return (
              <div
                key={g.id}
                onClick={() => handleGameClick(g.id)}
                className={`rounded-2xl bg-[#141928] border overflow-hidden shadow-xl transition-all cursor-pointer group ${
                  isMaint
                    ? 'border-amber-500/40 opacity-75'
                    : 'border-slate-800 hover:border-blue-500/60 hover:-translate-y-0.5'
                }`}
              >
                <GameArtwork id={g.id} />

                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-black text-white text-sm truncate">{g.title}</h3>
                    {isMaint ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        MAINT
                      </span>
                    ) : (
                      <div className="w-6 h-6 rounded-lg bg-blue-600 group-hover:bg-blue-500 text-white flex items-center justify-center shrink-0">
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">{g.provider}</span>
                    <span className="text-emerald-400 font-mono font-bold">{g.range}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. Private Friend Room */}
      {currentUser && (
        <div className="p-4 rounded-3xl bg-[#141928] border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" /> Private Room
            </span>
            <span className="text-[10px] text-amber-400 font-medium">Join or Create</span>
          </div>

          <form onSubmit={handleRoomCodeSubmit} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="6-character room code"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="flex-1 bg-[#090d16] border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono uppercase tracking-widest focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition cursor-pointer"
            >
              Join
            </button>
          </form>

          <button
            onClick={() => onSelectGame('ludo')}
            className="w-full py-2.5 rounded-xl bg-[#1c2438] hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700/80 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" /> Create Private Room
          </button>
        </div>
      )}

      {/* 7. Online Friends Carousel */}
      {currentUser && (
        <div>
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-cyan-400" /> Online Friends ({onlineFriends.length})
            </span>
            <span className="text-[10px] text-slate-500">Tap to Challenge</span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
            {onlineFriends.length === 0 ? (
              <div className="p-3 bg-[#141928] border border-slate-800/80 rounded-2xl w-full text-center text-xs text-slate-400">
                No friends online right now. Add friends in the Friends tab.
              </div>
            ) : (
              onlineFriends.map(friend => (
                <button
                  key={friend.id}
                  onClick={() => onInviteFriend(friend)}
                  className="flex flex-col items-center shrink-0 group cursor-pointer"
                >
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-cyan-400 to-blue-600 shadow-md group-hover:scale-105 transition-transform flex items-center justify-center">
                      <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-black text-cyan-400 text-xs">
                        {(friend.username || 'FR').slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <span className="w-3 h-3 bg-emerald-400 border-2 border-slate-950 rounded-full absolute bottom-0 right-0" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 mt-1 max-w-[65px] truncate">
                    {friend.username}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* 8. Odds96-style Payment & Trust Footer */}
      <div className="p-4 rounded-3xl bg-[#141928] border border-slate-800/80 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-2.5 rounded-2xl bg-[#090d16] border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] font-bold text-white block">Secure Escrow</span>
            <span className="text-[9px] text-slate-400">100% Fair Play</span>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#090d16] border border-slate-800">
            <Zap className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <span className="text-[10px] font-bold text-white block">Fast Cashout</span>
            <span className="text-[9px] text-slate-400">15–45 Min</span>
          </div>
          <div className="p-2.5 rounded-2xl bg-[#090d16] border border-slate-800">
            <Award className="w-4 h-4 text-blue-400 mx-auto mb-1" />
            <span className="text-[10px] font-bold text-white block">95% Payout</span>
            <span className="text-[9px] text-slate-400">5% Platform Fee</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-1.5 font-bold">
            <span className="px-2 py-0.5 rounded bg-[#e2136e]/20 text-rose-300">bKash</span>
            <span className="px-2 py-0.5 rounded bg-[#f7941d]/20 text-amber-300">Nagad</span>
            <span className="px-2 py-0.5 rounded bg-[#8c3494]/20 text-purple-300">Rocket</span>
          </div>
          <span>18+ • © 2026 BD999.live</span>
        </div>
      </div>
    </div>
  );
}
