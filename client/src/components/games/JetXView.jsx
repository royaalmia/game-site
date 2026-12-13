import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Plus, Menu, ChevronDown } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const INITIAL_HISTORY = [8.16, 2.19, 1.77, 2.64, 1.15, 2.01, 1.95, 5.96, 3.32];

const LIVE_PLAYERS = [
  { name: 'c•••9', bet: 6296.65, x: 1.63, win: 10263.53 },
  { name: 'A•••4', bet: 2709.67, x: 1.48, win: 4010.31 },
  { name: 'c•••8', bet: 2376.77, x: 1.61, win: 3826.59 },
  { name: 'm•••U', bet: 2027.19, x: 1.78, win: 3608.39 }
];

export default function JetXView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'flying' | 'crashed'
  const [multiplier, setMultiplier] = useState(1.0);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [fourPanelMode, setFourPanelMode] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [activeTab, setActiveTab] = useState('players');
  const [errMsg, setErrMsg] = useState('');
  const [winToast, setWinToast] = useState('');

  // Up to 4 independent bet slots (default 2 shown, 4 when "Try 4 Bets Panel" clicked)
  const [slots, setSlots] = useState([
    { id: 1, bet: 100, autoCollect: false, collectTarget: 2.0, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 },
    { id: 2, bet: 100, autoCollect: false, collectTarget: 3.0, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 },
    { id: 3, bet: 50, autoCollect: false, collectTarget: 2.5, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 },
    { id: 4, bet: 200, autoCollect: false, collectTarget: 5.0, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 }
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

  const visibleSlots = fourPanelMode ? slots : slots.slice(0, 2);

  const updateSlot = (idx, patch) => {
    setSlots(prev => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const cashoutSlot = async (idx, mVal) => {
    const slot = slotsRef.current[idx];
    if (!slot || slot.status !== 'flying' || !slot.roundId) return;

    updateSlot(idx, { status: 'cashing' });
    try {
      const res = await apiFetch('/api/casino/jetx/cashout', {
        method: 'POST',
        body: JSON.stringify({ roundId: slot.roundId, multiplier: mVal })
      });
      setBalance(res.newBalance);
      updateSlot(idx, { status: 'cashed', cashedAt: mVal, winAmount: res.winAmount });
      setWinToast(`Won +${res.winAmount.toFixed(2)} ৳ @ ${mVal.toFixed(2)}x`);
      sound.playWin();
      try { confetti({ particleCount: 55, spread: 55, origin: { y: 0.45 } }); } catch {}
      if (onBalanceChange) onBalanceChange();
    } catch (err) {
      updateSlot(idx, { status: 'crashed' });
      setErrMsg(err.message || 'Flew Away before collect!');
    }
  };

  const startFlightWithSlots = async (indicesToBet) => {
    if (phase === 'flying') return;
    setErrMsg('');
    setWinToast('');
    setEditingSlot(null);

    const totalCost = indicesToBet.reduce((sum, idx) => sum + slotsRef.current[idx].bet, 0);
    if (balance < totalCost) {
      setErrMsg(`Insufficient balance! Need ${totalCost.toFixed(2)} ৳.`);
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
          slotsRef.current.forEach((s, idx) => {
            if (s.status === 'flying' && s.autoCollect && nextM >= s.collectTarget) {
              cashoutSlot(idx, nextM);
            }
          });
        }
      }, 60);
    } catch (err) {
      setErrMsg(err.message || 'Failed to launch JetX.');
    }
  };

  const jetProgress = phase === 'flying' ? Math.min(1, (multiplier - 1) / 5) : phase === 'crashed' ? 0.9 : 0;

  return (
    <div className="max-w-md mx-auto pb-24 bg-[#12141c] text-white select-none min-h-screen">
      {/* Top Browser/App Strip */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#0b0d12]">
        <button
          onClick={() => {
            if (timerRef.current) clearInterval(timerRef.current);
            onLeave();
          }}
          className="flex items-center gap-1 text-slate-300 hover:text-white text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center gap-1.5">
          <div className="px-3 py-1 rounded-lg bg-[#1c1f2b] border border-slate-700/70 text-xs font-mono font-bold text-white">
            ৳ {balance.toFixed(2)}
          </div>
          <button
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
            className="w-7 h-7 rounded-lg bg-[#fde68a] hover:bg-[#fcd34d] text-slate-950 flex items-center justify-center font-black cursor-pointer"
            title="Deposit"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sky Canvas (Sunset Purple-Pink when Flying, Dark Dusk when Idle/Crashed) */}
      <div
        className={`relative h-64 overflow-hidden flex flex-col justify-between transition-colors duration-700 ${
          phase === 'flying'
            ? 'bg-gradient-to-b from-[#2f2341] via-[#7c596a] to-[#a9787b]'
            : phase === 'crashed'
            ? 'bg-gradient-to-b from-[#1a1f33] via-[#272f4a] to-[#171b2b]'
            : 'bg-gradient-to-b from-[#171c2b] via-[#22283d] to-[#151824]'
        }`}
      >
        {/* JetX Header + Balance Pill inside Canvas */}
        <div className="relative z-20 flex items-center justify-between px-3 pt-2.5">
          <div className="text-xl font-black italic tracking-tight">
            <span className="text-white">Jet</span>
            <span className="text-[#facc15]">X</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-2.5 py-1 rounded-full bg-black/45 border border-white/15 text-xs font-mono font-bold text-white">
              {balance.toFixed(2)} ৳
            </div>
            <button
              onClick={() => setActiveTab(t => (t === 'rounds' ? 'players' : 'rounds'))}
              className="w-7 h-7 rounded-full bg-black/45 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* History Multipliers Strip */}
        <div className="relative z-20 flex items-center gap-1.5 px-3 overflow-x-auto no-scrollbar">
          {history.map((h, i) => (
            <span
              key={i}
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black shrink-0 ${
                h >= 2
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/30'
                  : 'bg-black/40 text-slate-300 border border-white/10'
              }`}
            >
              {Number(h).toFixed(2)}x
            </span>
          ))}
          <span className="w-5 h-5 rounded-full bg-black/45 flex items-center justify-center shrink-0">
            <ChevronDown className="w-3 h-3 text-slate-300" />
          </span>
        </div>

        {/* Parachuters + Airport Silhouette */}
        {phase === 'flying' && (
          <div className="absolute left-6 top-20 opacity-35 pointer-events-none flex gap-3 text-xl">
            <span className="animate-bounce">🪂</span>
            <span className="animate-pulse mt-3">🪂</span>
          </div>
        )}

        {/* Supersonic Yellow-Silver JetX Plane */}
        <div
          className="absolute z-10 transition-all duration-150 pointer-events-none"
          style={{
            left: phase === 'flying' ? `${22 + jetProgress * 46}%` : phase === 'crashed' ? '78%' : '42%',
            top: phase === 'flying' ? `${48 - jetProgress * 18}%` : phase === 'crashed' ? '18%' : '36%',
            transform:
              phase === 'flying'
                ? 'translate(-50%, -50%) rotate(-12deg) scale(1.15)'
                : phase === 'crashed'
                ? 'translate(-50%, -50%) rotate(15deg) scale(0.75)'
                : 'translate(-50%, -50%) rotate(0deg) scale(0.95)',
            opacity: phase === 'crashed' ? 0.25 : phase === 'idle' ? 0.35 : 1
          }}
        >
          <svg viewBox="0 0 210 85" className="w-40 h-16 drop-shadow-[0_10px_20px_rgba(0,0,0,0.65)]">
            {phase === 'flying' && (
              <>
                <ellipse cx="22" cy="48" rx="26" ry="6" fill="#fb923c" opacity="0.95" />
                <ellipse cx="34" cy="48" rx="14" ry="3.5" fill="#fef08a" />
              </>
            )}
            <polygon points="42,44 26,18 56,42" fill="#eab308" />
            <polygon points="74,50 112,68 134,50" fill="#ca8a04" />
            <polygon points="42,48 172,28 198,35 158,50" fill="#f8fafc" />
            <polygon points="145,32 198,35 168,45 138,44" fill="#facc15" />
            <polygon points="54,44 155,31 162,36 60,48" fill="#facc15" />
            <polygon points="118,33 150,29 142,38 112,39" fill="#0f172a" />
          </svg>
        </div>

        {/* Center Multiplier / Status */}
        <div className="relative z-20 flex-1 flex flex-col items-center justify-center pb-3">
          {phase === 'idle' && (
            <>
              <h2 className="text-2xl font-black text-white drop-shadow">Place a bet</h2>
              <span className="mt-2 px-3 py-0.5 rounded-full bg-black/50 border border-white/10 text-[11px] font-bold text-slate-300">
                Ready for Takeoff
              </span>
            </>
          )}

          {phase === 'flying' && (
            <>
              <div className="text-5xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
                {multiplier.toFixed(2)}
                <span className="italic ml-1">x</span>
              </div>
              <span className="mt-1 px-3 py-0.5 rounded-full bg-black/45 border border-white/15 text-[11px] font-bold text-slate-200">
                {slots.filter(s => s.status === 'flying' || s.status === 'cashed').length || 1} Active Bet
              </span>
            </>
          )}

          {phase === 'crashed' && (
            <>
              <div className="text-xl font-black text-white drop-shadow">Flew Away!</div>
              <div className="text-5xl font-black tracking-tight text-[#f43f5e] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
                {multiplier.toFixed(2)}
                <span className="italic ml-1">x</span>
              </div>
            </>
          )}

          {winToast && (
            <div className="mt-1 px-3 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-black shadow-lg">
              {winToast}
            </div>
          )}
        </div>
      </div>

      {/* Try 4 Bets Panel Banner */}
      <button
        type="button"
        onClick={() => setFourPanelMode(m => !m)}
        className="w-full py-2 px-3 bg-gradient-to-r from-[#2c2511] via-[#3f3414] to-[#2c2511] border-y border-yellow-500/25 flex items-center justify-center gap-2 text-xs font-bold cursor-pointer hover:brightness-110"
      >
        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black uppercase">New</span>
        <span className="text-[#fde047]">
          {fourPanelMode ? 'Switch to 2 Bets Panel' : 'Try 4 Bets Panel'} &gt;
        </span>
      </button>

      {errMsg && (
        <div className="mx-3 mt-2 p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs text-center font-bold">
          {errMsg}
        </div>
      )}

      {/* 2 or 4 Yellow Bet Buttons */}
      <div className="p-3 bg-[#151822] space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          {visibleSlots.map((slot, idx) => {
            const isFlying = slot.status === 'flying';
            const isCashed = slot.status === 'cashed';
            return (
              <div key={slot.id} className="space-y-1.5">
                {isFlying ? (
                  <button
                    onClick={() => cashoutSlot(idx, multRef.current)}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-base font-mono font-black">
                      {(slot.bet * multiplier).toFixed(2)} ৳
                    </span>
                    <span className="text-[11px] font-bold">Collect</span>
                  </button>
                ) : isCashed ? (
                  <div className="w-full py-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black flex flex-col items-center justify-center">
                    <span className="text-sm font-mono">+{slot.winAmount.toFixed(2)} ৳</span>
                    <span className="text-[10px]">Cashed @ {slot.cashedAt?.toFixed(2)}x</span>
                  </div>
                ) : (
                  <button
                    onClick={() => startFlightWithSlots([idx])}
                    disabled={phase === 'flying'}
                    className="w-full py-3.5 rounded-2xl bg-[#fde047] hover:bg-[#fef08a] disabled:opacity-45 text-slate-950 font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-base font-mono font-black">{slot.bet.toFixed(2)} ৳</span>
                    <span className="text-[11px] font-bold text-slate-800">Bet</span>
                  </button>
                )}

                {/* Compact Amount / Auto Selector Toggle */}
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    disabled={phase === 'flying'}
                    onClick={() => setEditingSlot(editingSlot === idx ? null : idx)}
                    className="text-[10px] text-slate-400 hover:text-yellow-300 font-bold cursor-pointer disabled:opacity-40"
                  >
                    Edit ৳{slot.bet}
                  </button>
                  <label className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.autoCollect}
                      onChange={e => updateSlot(idx, { autoCollect: e.target.checked })}
                      className="accent-yellow-400"
                    />
                    Auto {slot.collectTarget}x
                  </label>
                </div>

                {editingSlot === idx && phase !== 'flying' && (
                  <div className="p-2 rounded-xl bg-[#0e1118] border border-slate-700 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1">
                      {[20, 50, 100, 500].map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            updateSlot(idx, { bet: v });
                            setEditingSlot(null);
                          }}
                          className="py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-white cursor-pointer"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Auto X:</span>
                      <input
                        type="number"
                        step="0.1"
                        min="1.1"
                        value={slot.collectTarget}
                        onChange={e => updateSlot(idx, { collectTarget: parseFloat(e.target.value) || 2.0 })}
                        className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-yellow-300 font-mono text-right"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bet All Active Panels Button */}
        {phase !== 'flying' && (
          <button
            type="button"
            onClick={() => startFlightWithSlots(visibleSlots.map((_, i) => i))}
            className="w-full py-2 rounded-xl bg-[#1e2330] hover:bg-[#272d3d] border border-yellow-400/25 text-yellow-300 text-xs font-black cursor-pointer"
          >
            Bet All {visibleSlots.length} Panels ({visibleSlots.reduce((s, x) => s + x.bet, 0).toFixed(2)} ৳)
          </button>
        )}
      </div>

      {/* Bottom Players / Rounds / Top Tabs & Table */}
      <div className="px-3 pt-2 space-y-2.5">
        <div className="grid grid-cols-3 bg-[#1c202d] rounded-full p-1 text-xs font-bold">
          {['players', 'rounds', 'top'].map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`py-1.5 rounded-full capitalize cursor-pointer transition ${
                activeTab === t ? 'bg-[#2c3144] text-white shadow' : 'text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Summary Card */}
        <div className="p-3 rounded-2xl bg-[#1a1e2a] border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-sm font-black text-white">466 Bets</div>
            <div className="text-[11px] text-slate-400">741 Players</div>
          </div>
          <div className="text-right">
            <div className="text-sm font-mono font-black text-white">45,331.32 ৳</div>
            <div className="text-[11px] text-slate-400">Total win</div>
          </div>
        </div>

        {/* Live Table */}
        <div className="text-xs">
          <div className="grid grid-cols-4 text-[11px] text-slate-500 font-bold pb-1.5 px-1">
            <span>Player</span>
            <span>Bet</span>
            <span>X</span>
            <span className="text-right">Win</span>
          </div>
          {activeTab === 'rounds' ? (
            <div className="flex flex-wrap gap-1.5 py-2">
              {history.map((h, i) => (
                <span
                  key={i}
                  className={`px-2.5 py-1 rounded-full font-mono font-black text-[11px] ${
                    h >= 2 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {Number(h).toFixed(2)}x
                </span>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {LIVE_PLAYERS.map((p, idx) => (
                <div key={idx} className="grid grid-cols-4 py-2 px-1 items-center font-mono text-[11px]">
                  <span className="text-slate-200 font-sans font-bold">{p.name}</span>
                  <span className="text-slate-300">{p.bet.toFixed(2)} ৳</span>
                  <span className="text-slate-300">{p.x.toFixed(2)}x</span>
                  <span className="text-right text-emerald-400 font-bold">{p.win.toFixed(2)} ৳</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
