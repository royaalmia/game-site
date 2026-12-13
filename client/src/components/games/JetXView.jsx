import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, RefreshCw, Wifi, Users } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const INITIAL_HISTORY = [2.07, 1.07, 8.05, 1.15, 3.82, 34.56, 1.44, 5.12];

export default function JetXView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'flying' | 'crashed'
  const [multiplier, setMultiplier] = useState(1.0);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [globalAuto, setGlobalAuto] = useState(false);
  const [activeTab, setActiveTab] = useState('players');
  const [errMsg, setErrMsg] = useState('');
  const [winToast, setWinToast] = useState('');

  // Two independent bet slots (matching Aviator & JetX dual-bet)
  const [slots, setSlots] = useState([
    { id: 1, bet: 20, autoTarget: 2.0, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 },
    { id: 2, bet: 50, autoTarget: 3.5, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 }
  ]);

  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const timerRef = useRef(null);
  const multRef = useRef(1.0);
  const flightCrashRef = useRef(2.0);

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentUser?.balance]);

  const updateSlot = (idx, patch) => {
    setSlots(prev => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const adjustBet = (idx, delta) => {
    if (phase === 'flying') return;
    setSlots(prev =>
      prev.map((s, i) =>
        i === idx ? { ...s, bet: Math.max(10, Math.min(10000, s.bet + delta)) } : s
      )
    );
  };

  const cashoutSlot = async (idx, mVal) => {
    const slot = slotsRef.current[idx];
    if (!slot || slot.status !== 'flying' || !slot.roundId) return;

    // Optimistically mark cashing so it doesn't double-fire
    updateSlot(idx, { status: 'cashing' });
    try {
      const res = await apiFetch('/api/casino/jetx/cashout', {
        method: 'POST',
        body: JSON.stringify({ roundId: slot.roundId, multiplier: mVal })
      });
      setBalance(res.newBalance);
      updateSlot(idx, { status: 'cashed', cashedAt: mVal, winAmount: res.winAmount });
      setWinToast(`Jet #${idx + 1} Cashed +৳${res.winAmount.toFixed(2)} @ ${mVal.toFixed(2)}x`);
      sound.playWin();
      try { confetti({ particleCount: 50, spread: 55, origin: { y: 0.6 } }); } catch {}
      if (onBalanceChange) onBalanceChange();
    } catch (err) {
      updateSlot(idx, { status: 'crashed' });
      setErrMsg(err.message || `Slot #${idx + 1} crashed before cashout!`);
    }
  };

  const startFlightWithSlots = async (indicesToBet) => {
    if (phase === 'flying') return;
    setErrMsg('');
    setWinToast('');

    const totalCost = indicesToBet.reduce((sum, idx) => sum + slotsRef.current[idx].bet, 0);
    if (balance < totalCost) {
      setErrMsg(`Insufficient balance! Need ৳${totalCost.toFixed(2)} to place bet(s).`);
      return;
    }

    try {
      const started = [];
      let latestBalance = balance;
      for (const idx of indicesToBet) {
        const res = await apiFetch('/api/casino/jetx/start', {
          method: 'POST',
          body: JSON.stringify({ betAmount: slotsRef.current[idx].bet })
        });
        latestBalance = res.newBalance;
        started.push({ idx, roundId: res.roundId, crashPoint: res.crashPoint });
      }

      setBalance(latestBalance);
      // Use minimum crashPoint across active bets so server cashout is always valid while flying
      const minCrash = Math.min(...started.map(s => s.crashPoint));
      flightCrashRef.current = minCrash;

      setSlots(prev =>
        prev.map((s, i) => {
          const hit = started.find(x => x.idx === i);
          if (hit) {
            return { ...s, status: 'flying', roundId: hit.roundId, crashPoint: hit.crashPoint, cashedAt: null, winAmount: 0 };
          }
          return { ...s, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 };
        })
      );

      setMultiplier(1.0);
      multRef.current = 1.0;
      setPhase('flying');
      sound.playClick();

      const startTs = Date.now();
      if (timerRef.current) clearInterval(timerRef.current);

      timerRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTs) / 1000;
        const nextM = +(Math.pow(Math.E, 0.145 * elapsed)).toFixed(2);

        if (nextM >= flightCrashRef.current) {
          clearInterval(timerRef.current);
          setMultiplier(flightCrashRef.current);
          setPhase('crashed');
          setSlots(prev =>
            prev.map(s => (s.status === 'flying' ? { ...s, status: 'crashed' } : s))
          );
          setHistory(h => [flightCrashRef.current, ...h].slice(0, 12));
          if (onBalanceChange) onBalanceChange();
        } else {
          multRef.current = nextM;
          setMultiplier(nextM);
          if (globalAuto) {
            slotsRef.current.forEach((s, idx) => {
              if (s.status === 'flying' && nextM >= s.autoTarget) {
                cashoutSlot(idx, nextM);
              }
            });
          }
        }
      }, 60);
    } catch (err) {
      setErrMsg(err.message || 'Failed to launch JetX.');
    }
  };

  const activeBetCount = slots.filter(s => s.status === 'flying' || s.status === 'cashed').length;
  const jetProgress = phase === 'flying' ? Math.min(1, (multiplier - 1) / 6) : phase === 'crashed' ? 0.85 : 0;

  return (
    <div className="max-w-md mx-auto px-2 sm:px-3 pb-24 space-y-2.5 text-white select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <button
          onClick={() => {
            if (timerRef.current) clearInterval(timerRef.current);
            onLeave();
          }}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1a1d29] border border-slate-700/70 text-slate-200 text-xs font-bold cursor-pointer hover:bg-slate-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>

        <div className="flex items-center gap-1 text-xl font-black italic tracking-tight">
          <span className="text-white">Jet</span>
          <span className="text-[#facc15] drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]">X</span>
        </div>

        <button
          onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1a1d29] border border-slate-700/80 text-xs font-mono font-bold text-white cursor-pointer hover:border-yellow-400/50"
        >
          <span className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[10px] text-yellow-400 font-black">৳</span>
          <span>{balance.toFixed(2)}</span>
        </button>
      </div>

      {/* History Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {history.map((h, i) => (
          <span
            key={i}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-black shrink-0 border ${
              h >= 10
                ? 'bg-yellow-500/15 border-yellow-500/40 text-yellow-300'
                : h >= 2
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}
          >
            {Number(h).toFixed(2)}x
          </span>
        ))}
      </div>

      {/* Deep Space Flight Canvas (Matching Screenshot #1) */}
      <div className="relative h-60 rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl bg-[radial-gradient(ellipse_at_top_right,#1e1b4b_0%,#0b0e17_55%,#05070c_100%)] flex flex-col items-center justify-center">
        {/* Stars & Asteroid */}
        <div className="absolute inset-0 pointer-events-none opacity-60">
          <div className="absolute top-6 left-8 w-1 h-1 bg-white rounded-full animate-pulse" />
          <div className="absolute top-14 left-24 w-0.5 h-0.5 bg-cyan-300 rounded-full" />
          <div className="absolute top-10 right-14 w-1 h-1 bg-yellow-200 rounded-full animate-pulse" />
          <div className="absolute bottom-14 left-12 w-1 h-1 bg-purple-300 rounded-full" />
          <div className="absolute bottom-20 right-20 w-0.5 h-0.5 bg-white rounded-full" />
          {/* Planet/Asteroid silhouette */}
          <div className="absolute top-5 left-5 w-16 h-16 rounded-full bg-gradient-to-br from-slate-600/20 to-transparent blur-[1px]" />
        </div>

        {/* Trajectory Glow Curve */}
        <svg viewBox="0 0 360 220" className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <linearGradient id="jetTrail" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
              <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#facc15" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          {phase === 'flying' && (
            <path
              d={`M 20 195 Q 150 175 ${120 + jetProgress * 150} ${150 - jetProgress * 95}`}
              fill="none"
              stroke="url(#jetTrail)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Supersonic Yellow-Black JetX Fighter */}
        <div
          className="relative z-10 transition-all duration-150"
          style={{
            transform:
              phase === 'flying'
                ? `translate(${(jetProgress - 0.3) * 35}px, ${-14 - jetProgress * 22}px) rotate(-14deg) scale(1.08)`
                : phase === 'crashed'
                ? 'translate(25px, -25px) rotate(18deg) scale(0.75)'
                : 'translate(0px, 0px) rotate(-8deg)'
          }}
        >
          {phase === 'crashed' ? (
            <div className="text-5xl animate-ping">💥</div>
          ) : (
            <svg viewBox="0 0 220 90" className="w-40 h-16 drop-shadow-[0_12px_24px_rgba(250,204,21,0.35)]">
              {/* Cyan Afterburner Flame */}
              {phase === 'flying' && (
                <g>
                  <ellipse cx="26" cy="52" rx="22" ry="5" fill="#22d3ee" opacity="0.85" />
                  <ellipse cx="32" cy="52" rx="12" ry="3" fill="#ffffff" />
                </g>
              )}
              {/* Tail Fin */}
              <polygon points="35,48 22,22 48,44" fill="#eab308" />
              {/* Lower Wing */}
              <polygon points="65,52 105,68 130,52" fill="#ca8a04" />
              {/* Main Fuselage */}
              <polygon points="36,52 175,32 204,38 168,52" fill="#f8fafc" />
              {/* Yellow Nose & Racing Stripe */}
              <polygon points="150,36 204,38 175,47 140,46" fill="#facc15" />
              <polygon points="48,48 155,34 162,39 55,52" fill="#facc15" />
              {/* Dark Cockpit Canopy */}
              <polygon points="122,36 155,32 146,41 116,42" fill="#0f172a" />
              {/* Upper Wing */}
              <polygon points="75,45 95,25 125,41" fill="#fde047" />
            </svg>
          )}
        </div>

        {/* Center Multiplier */}
        <div className="relative z-10 text-center -mt-1">
          <div
            className={`text-5xl font-black font-mono tracking-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)] ${
              phase === 'crashed' ? 'text-rose-500' : 'text-white'
            }`}
          >
            {multiplier.toFixed(2)}
            <span className="text-3xl italic ml-0.5 text-slate-200">x</span>
          </div>
          <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/50 border border-white/10 text-[11px] font-bold text-slate-300">
            {phase === 'crashed' ? (
              <span className="text-rose-400 uppercase font-black">Crashed!</span>
            ) : (
              <span>{activeBetCount} {activeBetCount === 1 ? 'Bet' : 'Bets'}</span>
            )}
          </div>
        </div>

        {/* Toast win banner */}
        {winToast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-black shadow-lg whitespace-nowrap">
            {winToast}
          </div>
        )}

        {/* Bottom Canvas Telemetry */}
        <div className="absolute bottom-2.5 inset-x-4 flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span className="flex items-center gap-1">
            <Wifi className="w-3 h-3 text-emerald-400" /> 84MS
          </span>
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3 text-yellow-400" /> 142 Online
          </span>
        </div>
      </div>

      {errMsg && (
        <div className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs text-center font-bold">
          {errMsg}
        </div>
      )}

      {/* Dual Bet Controls Panel (Matching Screenshot #1) */}
      <div className="bg-[#141720] border border-slate-800 rounded-3xl p-3 space-y-2.5 shadow-xl">
        {/* Auto Cashout Row */}
        <div className="flex items-center justify-between px-1">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer">
            <button
              type="button"
              onClick={() => setGlobalAuto(a => !a)}
              className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                globalAuto ? 'bg-yellow-400' : 'bg-slate-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  globalAuto ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
            <span>Auto cashout</span>
          </label>
          <button
            onClick={() => {
              if (phase !== 'flying') setWinToast('');
            }}
            className="p-1 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
            title="Reset"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 2 Side-by-Side Bet Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          {slots.map((slot, idx) => {
            const isFlying = slot.status === 'flying';
            const isCashed = slot.status === 'cashed';
            return (
              <div
                key={slot.id}
                className="bg-[#1b1f2b] border border-slate-700/60 rounded-2xl p-2 space-y-2"
              >
                {/* Amount Stepper */}
                <div className="flex items-center justify-between bg-[#10131a] border border-slate-800 rounded-xl px-2 py-1.5">
                  <button
                    onClick={() => adjustBet(idx, -10)}
                    disabled={phase === 'flying'}
                    className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="font-mono font-black text-xs text-white">
                    ৳ {slot.bet.toFixed(0)}
                  </span>
                  <button
                    onClick={() => adjustBet(idx, 20)}
                    disabled={phase === 'flying'}
                    className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-3 gap-1">
                  {[20, 50, 100].map(amt => (
                    <button
                      key={amt}
                      onClick={() => updateSlot(idx, { bet: amt })}
                      disabled={phase === 'flying'}
                      className="py-0.5 rounded bg-slate-900 text-[10px] font-mono text-slate-400 hover:text-white cursor-pointer disabled:opacity-40"
                    >
                      {amt}
                    </button>
                  ))}
                </div>

                {globalAuto && (
                  <div className="flex items-center justify-between text-[10px] bg-slate-950/70 rounded-lg px-2 py-1">
                    <span className="text-slate-400">Target</span>
                    <input
                      type="number"
                      step="0.1"
                      min="1.1"
                      value={slot.autoTarget}
                      disabled={phase === 'flying'}
                      onChange={e => updateSlot(idx, { autoTarget: parseFloat(e.target.value) || 2.0 })}
                      className="w-14 bg-transparent text-right font-mono font-bold text-yellow-400 outline-none"
                    />
                  </div>
                )}

                {/* Action Button */}
                {isFlying ? (
                  <button
                    onClick={() => cashoutSlot(idx, multRef.current)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-black text-xs shadow-lg cursor-pointer active:scale-95 transition"
                  >
                    Cash Out ৳{(slot.bet * multiplier).toFixed(0)}
                  </button>
                ) : isCashed ? (
                  <div className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black text-[11px] text-center">
                    Won +৳{slot.winAmount.toFixed(0)}
                  </div>
                ) : (
                  <button
                    onClick={() => startFlightWithSlots([idx])}
                    disabled={phase === 'flying'}
                    className="w-full py-2.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] disabled:opacity-40 text-slate-950 font-black text-sm shadow-lg cursor-pointer active:scale-95 transition"
                  >
                    Bet
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Place All Bets Button */}
        <button
          onClick={() => {
            if (phase === 'flying') {
              slots.forEach((s, idx) => {
                if (s.status === 'flying') cashoutSlot(idx, multRef.current);
              });
            } else {
              startFlightWithSlots([0, 1]);
            }
          }}
          className={`w-full py-3 rounded-2xl font-black text-sm transition cursor-pointer shadow-lg ${
            phase === 'flying'
              ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
              : 'bg-[#2a2414] hover:bg-[#3a3118] border border-yellow-500/30 text-[#facc15]'
          }`}
        >
          {phase === 'flying' ? 'Cash Out All Active Bets' : 'Place all bets (2x)'}
        </button>

        {/* Bottom Tabs */}
        <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800/80 text-xs font-bold">
          {['players', 'rounds', 'top'].map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`py-1.5 rounded-xl capitalize cursor-pointer transition ${
                activeTab === t ? 'bg-[#232838] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
