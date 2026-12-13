import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/sound';
import { apiFetch } from '../utils/api';
import HomeSlider from './HomeSlider';
import {
  Sparkles, Users, Gift, ShieldCheck, Bot,
  Rocket, Zap, Crown, Gamepad2, LayoutGrid, Key, Plus, Award
} from 'lucide-react';

const RECENT_WINNERS = [
  { name: 'Tanvir', game: 'Aviator', amount: 1450 },
  { name: 'Sakib', game: 'Super Ace', amount: 880 },
  { name: 'Rakibul', game: 'Ludo 1v1', amount: 190 },
  { name: 'Ashik', game: 'Ludo 4-Player', amount: 475 },
  { name: 'Farhan', game: 'Chess 1v1', amount: 950 },
  { name: 'Mehedi', game: 'Carrom 1v1', amount: 380 }
];

const REAL_GAME_LOGOS = {
  ludo: '/games/ludo.png',
  chess: '/games/chess.jpg',
  carrom: '/games/carrom.png',
  super_ace: '/games/super-ace.jpg',
  crazy777: '/games/crazy777.jpg',
  fortune_gems: '/games/fortune-gems.jpg',
  jetx: '/games/jetx.jpg',
  money_coming: '/games/money-coming.jpg'
};

function GameArtwork({ id }) {
  if (REAL_GAME_LOGOS[id]) {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-[#0d1018]">
        <img
          src={REAL_GAME_LOGOS[id]}
          alt={id}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
    );
  }

  if (id === 'aviator') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-[#141416] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          {/* Dark sunburst rays */}
          <radialGradient id="avGlow" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#3f1018" />
            <stop offset="100%" stopColor="#121215" />
          </radialGradient>
          <rect width="220" height="110" fill="url(#avGlow)" />
          {/* Red Spribe-style airplane */}
          <g transform="translate(115,32) rotate(-14)">
            <ellipse cx="0" cy="0" rx="26" ry="7" fill="#e11d48" />
            <path d="M-6,-5 L6,-18 L15,-5 Z" fill="#f43f5e" />
            <path d="M-24,0 L-32,-11 L-17,-3 Z" fill="#be123c" />
            <line x1="27" y1="-10" x2="27" y2="10" stroke="#fda4af" strokeWidth="2.5" />
          </g>
          <text x="110" y="78" textAnchor="middle" fill="#e11d48" fontSize="26" fontWeight="900" fontStyle="italic" fontFamily="sans-serif">
            Aviator
          </text>
        </svg>
      </div>
    );
  }

  if (id === 'super_ace') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#3f6212] via-[#84cc16]/70 to-[#14532d] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <radialGradient id="saBurst" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#65a30d" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#14532d" />
          </radialGradient>
          <rect width="220" height="110" fill="url(#saBurst)" />
          {/* Royal Red & Gold Crown */}
          <path d="M76,62 L68,26 L94,42 L110,16 L126,42 L152,26 L144,62 Z" fill="#dc2626" stroke="#fde047" strokeWidth="3.5" />
          <circle cx="68" cy="24" r="4" fill="#fef08a" />
          <circle cx="110" cy="14" r="5" fill="#fef08a" />
          <circle cx="152" cy="24" r="4" fill="#fef08a" />
          {/* SuperAce banner text */}
          <text x="110" y="88" textAnchor="middle" fill="#ffffff" stroke="#1e293b" strokeWidth="3" paintOrder="stroke" fontSize="22" fontWeight="900">
            SuperAce
          </text>
        </svg>
        <span className="absolute top-1.5 right-2 text-[11px] font-black text-yellow-300 drop-shadow">JL</span>
      </div>
    );
  }

  if (id === 'crazy777') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#6b0f1a] via-[#b91c1c] to-[#2e050b] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <text x="110" y="54" textAnchor="middle" fill="#fde047" stroke="#7f1d1d" strokeWidth="3" paintOrder="stroke" fontSize="34" fontWeight="900" fontStyle="italic">
            777
          </text>
          <text x="110" y="84" textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="900" fontStyle="italic">
            Crazy 777
          </text>
        </svg>
        <span className="absolute top-1.5 right-2 text-[11px] font-black text-yellow-300 drop-shadow">JL</span>
      </div>
    );
  }

  if (id === 'fortune_gems') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#78350f] via-[#d97706] to-[#451a03] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <polygon points="110,14 140,42 110,70 80,42" fill="#e11d48" stroke="#fef08a" strokeWidth="3" />
          <polygon points="62,32 82,48 62,64 42,48" fill="#2563eb" stroke="#bfdbfe" strokeWidth="2" />
          <polygon points="158,32 178,48 158,64 138,48" fill="#10b981" stroke="#a7f3d0" strokeWidth="2" />
          <text x="110" y="92" textAnchor="middle" fill="#fef08a" stroke="#451a03" strokeWidth="3" paintOrder="stroke" fontSize="17" fontWeight="900">
            FORTUNE GEMS 500
          </text>
        </svg>
        <span className="absolute top-1.5 right-2 text-[11px] font-black text-yellow-300 drop-shadow">JL</span>
      </div>
    );
  }

  if (id === 'jetx') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-b from-[#1e293b] via-[#312e81] to-[#581c87] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <polygon points="55,54 155,28 170,34 140,54" fill="#facc15" />
          <polygon points="75,50 148,30 158,36 85,54" fill="#ffffff" />
          <text x="110" y="88" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="900" fontStyle="italic">
            Jet<tspan fill="#facc15">X</tspan>
          </text>
        </svg>
      </div>
    );
  }

  if (id === 'ludo') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#1e1b4b] via-[#1e293b] to-[#0f172a] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <g transform="translate(72,17)">
            <rect width="76" height="76" rx="10" fill="#0f172a" stroke="#475569" strokeWidth="2" />
            <rect x="4" y="4" width="30" height="30" rx="5" fill="#ef4444" />
            <rect x="42" y="4" width="30" height="30" rx="5" fill="#22c55e" />
            <rect x="4" y="42" width="30" height="30" rx="5" fill="#3b82f6" />
            <rect x="42" y="42" width="30" height="30" rx="5" fill="#eab308" />
            <polygon points="38,28 48,38 38,48 28,38" fill="#ffffff" />
          </g>
          <g transform="translate(152,58) rotate(12)">
            <rect width="26" height="26" rx="6" fill="#ffffff" />
            <circle cx="8" cy="8" r="2.2" fill="#0f172a" />
            <circle cx="18" cy="8" r="2.2" fill="#0f172a" />
            <circle cx="8" cy="18" r="2.2" fill="#0f172a" />
            <circle cx="18" cy="18" r="2.2" fill="#0f172a" />
            <circle cx="13" cy="13" r="2.2" fill="#ef4444" />
          </g>
        </svg>
      </div>
    );
  }

  if (id === 'chess') {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#090d16] flex items-center justify-center">
        <svg viewBox="0 0 220 110" className="w-full h-full">
          <g transform="translate(65,18)">
            <rect width="90" height="74" rx="8" fill="#1e293b" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="2" />
            <rect x="6" y="6" width="26" height="20" fill="#334155" />
            <rect x="58" y="6" width="26" height="20" fill="#334155" />
            <rect x="32" y="26" width="26" height="20" fill="#334155" />
            <rect x="6" y="46" width="26" height="20" fill="#334155" />
            <rect x="58" y="46" width="26" height="20" fill="#334155" />
          </g>
          <text x="110" y="68" textAnchor="middle" fill="#f6c98e" fontSize="42" fontWeight="900">♔</text>
        </svg>
      </div>
    );
  }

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
    </div>
  );
}

const GAME_CATALOG = [
  { id: 'aviator', title: 'Aviator', category: 'crash', provider: 'Spribe • RTP: 97%' },
  { id: 'jetx', title: 'JetX', category: 'crash', provider: 'SmartSoft • RTP: 97%' },
  { id: 'super_ace', title: 'Super Ace', category: 'slots', provider: 'JiliAsia • RTP: 96.6%' },
  { id: 'crazy777', title: 'Crazy 777', category: 'slots', provider: 'JiliAsia • RTP: 96.8%' },
  { id: 'fortune_gems', title: 'Fortune Gems 500', category: 'slots', provider: 'JiliAsia • RTP: 97%' },
  { id: 'money_coming', title: 'Money Coming', category: 'slots', provider: 'JiliAsia • RTP: 96.5%' },
  { id: 'ludo', title: 'Ludo Pro', category: 'board', provider: 'BD999 • 1v1 & 4P' },
  { id: 'chess', title: 'Chess Master', category: 'board', provider: 'BD999 • Strategy' },
  { id: 'carrom', title: 'Carrom Clash', category: 'board', provider: 'BD999 • Classic' }
];

export default function HomeDashboard({
  currentUser,
  friends = [],
  onlineUserIds = [],
  gameStatuses = { ludo: 'on', chess: 'on', carrom: 'on', super_ace: 'on', aviator: 'on' },
  announcement = '',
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
    if (!currentUser) return onOpenAuth('login');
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
      {/* 0. Live Admin Announcement */}
      {announcement && (
        <div className="bg-[#161922] border border-[#f6c98e]/30 rounded-2xl px-3.5 py-2 text-[11px] font-bold text-[#f6c98e] flex items-center gap-2 shadow">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{announcement}</span>
        </div>
      )}

      {/* 1. Odds96-Style Category Icon Tiles */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { id: 'all', label: 'All Games', icon: LayoutGrid },
          { id: 'crash', label: 'Crash Games', icon: Rocket },
          { id: 'slots', label: 'Slots', icon: Crown },
          { id: 'board', label: 'Board Games', icon: Gamepad2 }
        ].map(cat => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'bg-[#1c2130] border-[#f6c98e]/70 text-[#f6c98e] shadow-md'
                  : 'bg-[#161922] border-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold truncate w-full text-center">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Live Winners Ticker */}
      <div className="bg-[#161922] border border-slate-800/80 rounded-2xl px-3 py-2 flex items-center gap-2.5 text-xs overflow-hidden shadow">
        <div className="flex items-center gap-1.5 shrink-0 z-10 bg-[#161922] pr-2 border-r border-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-[#f6c98e] font-black text-[11px] shrink-0 uppercase">Live Wins</span>
        </div>
        <div className="overflow-hidden flex-1 relative whitespace-nowrap">
          <div className="animate-marquee flex items-center gap-6">
            {[...RECENT_WINNERS, ...RECENT_WINNERS].map((w, idx) => (
              <div key={idx} className="inline-flex items-center gap-1.5 shrink-0 text-xs">
                <span className="text-white font-bold">{w.name}</span>
                <span className="text-slate-400 text-[11px]">({w.game})</span>
                <span className="text-emerald-400 font-mono font-black">+৳{w.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Promotional Carousel */}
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

      {/* 4. Odds96-Style Popular Games Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-base font-black text-white tracking-tight">Popular Games</h2>
          {currentUser && (
            <button
              onClick={handleClaimDaily}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                dailyClaimed
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-[#f6c98e] text-slate-950'
              }`}
            >
              <Gift className="w-3 h-3" />
              {dailyClaimed ? 'Claimed' : 'Daily Bonus'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {visibleGames.map(g => {
            const st = statusOf(g.id);
            const isMaint = st === 'maintenance';
            return (
              <div
                key={g.id}
                onClick={() => handleGameClick(g.id)}
                className={`rounded-2xl bg-[#161922] border overflow-hidden shadow-lg transition-all cursor-pointer group ${
                  isMaint
                    ? 'border-amber-500/40 opacity-70'
                    : 'border-slate-800/80 hover:border-[#f6c98e]/60'
                }`}
              >
                <GameArtwork id={g.id} />
                <div className="p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-bold text-white text-xs sm:text-sm truncate">{g.title}</h3>
                    {isMaint && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        MAINT
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5 truncate">{g.provider}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Practice & Private Room */}
      <div className="grid grid-cols-1 gap-3">
        {!currentUser && (
          <button
            onClick={onStartPractice}
            className="w-full py-3 rounded-2xl bg-[#161922] hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#f6c98e]" /> Play Free Practice Mode vs AI
          </button>
        )}

        {currentUser && (
          <div className="p-4 rounded-2xl bg-[#161922] border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[#f6c98e]" /> Private Room
              </span>
              <button
                onClick={() => onSelectGame('ludo')}
                className="text-[11px] font-bold text-[#f6c98e] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Create Room
              </button>
            </div>

            <form onSubmit={handleRoomCodeSubmit} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Enter 6-character room code"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="flex-1 bg-[#0a0b0f] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase tracking-widest focus:outline-none focus:border-[#f6c98e]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#f6c98e] hover:bg-[#f5b867] text-slate-950 font-black text-xs cursor-pointer"
              >
                Join
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 6. Online Friends */}
      {currentUser && onlineFriends.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-cyan-400" /> Online Friends ({onlineFriends.length})
            </span>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
            {onlineFriends.map(friend => (
              <button
                key={friend.id}
                onClick={() => onInviteFriend(friend)}
                className="flex flex-col items-center shrink-0 cursor-pointer"
              >
                <div className="relative w-11 h-11 rounded-full bg-[#161922] border border-cyan-500/40 flex items-center justify-center font-black text-cyan-400 text-xs">
                  {(friend.username || 'FR').slice(0, 2).toUpperCase()}
                  <span className="w-2.5 h-2.5 bg-emerald-400 border-2 border-[#0a0b0f] rounded-full absolute bottom-0 right-0" />
                </div>
                <span className="text-[10px] font-bold text-slate-300 mt-1 max-w-[60px] truncate">{friend.username}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 7. Odds96-Style Footer */}
      <div className="p-4 rounded-2xl bg-[#161922] border border-slate-800/80 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-2 rounded-xl bg-[#0a0b0f] border border-slate-800/80">
            <ShieldCheck className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] font-bold text-white block">Secure Escrow</span>
          </div>
          <div className="p-2 rounded-xl bg-[#0a0b0f] border border-slate-800/80">
            <Zap className="w-4 h-4 text-[#f6c98e] mx-auto mb-1" />
            <span className="text-[10px] font-bold text-white block">15–45m Payout</span>
          </div>
          <div className="p-2 rounded-xl bg-[#0a0b0f] border border-slate-800/80">
            <Award className="w-4 h-4 text-blue-400 mx-auto mb-1" />
            <span className="text-[10px] font-bold text-white block">95% Win Pay</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-1.5 font-bold">
            <span className="px-2 py-0.5 rounded bg-[#e2136e]/20 text-rose-300">bKash</span>
            <span className="px-2 py-0.5 rounded bg-[#f7941d]/20 text-amber-300">Nagad</span>
            <span className="px-2 py-0.5 rounded bg-[#8c3494]/20 text-purple-300">Rocket</span>
          </div>
          <span>18+ • © 2026 bd999.live</span>
        </div>
      </div>
    </div>
  );
}
