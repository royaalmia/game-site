import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Plus, Menu, ChevronDown } from 'lucide-react';
import { sound } from '../../utils/sound';

export default function JetXView({ currentUser, socket, onLeave, onBalanceChange, onOpenWallet }) {
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [phase, setPhase] = useState('waiting'); // 'waiting' | 'flying' | 'crashed'
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(null);
  const [waitTimeLeft, setWaitTimeLeft] = useState(5);
  const [history, setHistory] = useState([8.16, 2.19, 1.77, 2.64, 1.15, 2.01, 1.95, 5.96]);
  const [allBets, setAllBets] = useState([]);
  const [fourPanelMode, setFourPanelMode] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [activeTab, setActiveTab] = useState('players');
  const [errMsg, setErrMsg] = useState('');
  const [winToast, setWinToast] = useState('');

  // Up to 4 independent bet slots synchronized with server AviatorEngine('jetx')
  const [slots, setSlots] = useState([
    { id: 0, bet: 100, autoCollect: false, collectTarget: 2.0, placed: false, cashedOut: false, cashoutMult: 0, winAmount: 0, queued: false },
    { id: 1, bet: 100, autoCollect: false, collectTarget: 3.0, placed: false, cashedOut: false, cashoutMult: 0, winAmount: 0, queued: false },
    { id: 2, bet: 50, autoCollect: false, collectTarget: 2.5, placed: false, cashedOut: false, cashoutMult: 0, winAmount: 0, queued: false },
    { id: 3, bet: 200, autoCollect: false, collectTarget: 5.0, placed: false, cashedOut: false, cashoutMult: 0, winAmount: 0, queued: false }
  ]);

  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
  }, [currentUser?.balance]);

  const updateSlot = (idx, patch) => {
    setSlots(prev => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  // Subscribe to real-time JetX socket events (identical to Aviator)
  useEffect(() => {
    if (!socket || !currentUser) return;

    socket.emit('jetx_get_state');

    const onState = (st) => {
      setPhase(st.phase);
      setMultiplier(st.multiplier || 1.0);
      setCrashPoint(st.crashPoint || null);
      setWaitTimeLeft(st.waitTimeLeft ?? 5);
      if (Array.isArray(st.history)) setHistory(st.history);
      if (Array.isArray(st.bets)) setAllBets(st.bets);

      if (st.phase === 'waiting') {
        setWinToast('');
        setSlots(prev =>
          prev.map((s, idx) => {
            const myActive = (st.bets || []).find(b => b.userId === currentUser.id && b.slot === idx);
            if (myActive) {
              return { ...s, placed: true, cashedOut: myActive.cashedOut, cashoutMult: myActive.cashoutMultiplier || 0, winAmount: myActive.winAmount || 0, queued: false };
            }
            // Auto-place queued bets as soon as new waiting round starts
            if (s.queued) {
              socket.emit('jetx_place_bet', {
                userId: currentUser.id,
                slot: idx,
                amount: s.bet,
                autoCashout: s.autoCollect ? s.collectTarget : null
              });
              return { ...s, placed: true, cashedOut: false, cashoutMult: 0, winAmount: 0, queued: false };
            }
            return { ...s, placed: false, cashedOut: false, cashoutMult: 0, winAmount: 0 };
          })
        );
      }
    };

    const onWait = ({ waitTimeLeft: wt }) => {
      setPhase('waiting');
      setWaitTimeLeft(wt);
    };

    const onTick = ({ multiplier: mult, bets }) => {
      setPhase('flying');
      setMultiplier(mult);
      if (Array.isArray(bets)) setAllBets(bets);
    };

    const onCrashed = ({ crashPoint: cp, history: h, bets }) => {
      setPhase('crashed');
      setMultiplier(cp);
      setCrashPoint(cp);
      if (Array.isArray(h)) setHistory(h);
      if (Array.isArray(bets)) setAllBets(bets);
      setSlots(prev => prev.map(s => (s.placed && !s.cashedOut ? { ...s, placed: false } : s)));
      if (onBalanceChange) onBalanceChange();
    };

    const onBetsUpdate = ({ bets }) => {
      if (Array.isArray(bets)) setAllBets(bets);
    };

    const onBetPlaced = ({ bet, newBalance }) => {
      if (typeof newBalance === 'number') setBalance(newBalance);
      if (bet) {
        updateSlot(bet.slot, { placed: true, cashedOut: false, queued: false });
      }
      if (onBalanceChange) onBalanceChange();
    };

    const onBetCancelled = ({ slot, newBalance }) => {
      if (typeof newBalance === 'number') setBalance(newBalance);
      updateSlot(slot, { placed: false, cashedOut: false, queued: false });
      if (onBalanceChange) onBalanceChange();
    };

    const onCashoutDone = ({ slot, multiplier: mVal, winAmount, newBalance }) => {
      if (typeof newBalance === 'number') setBalance(newBalance);
      updateSlot(slot, { cashedOut: true, cashoutMult: mVal, winAmount, placed: false });
      setWinToast(`Won +${winAmount.toFixed(2)} ৳ @ ${mVal.toFixed(2)}x`);
      sound.playWin();
      try { confetti({ particleCount: 55, spread: 55, origin: { y: 0.45 } }); } catch {}
      if (onBalanceChange) onBalanceChange();
    };

    const onCashoutSuccess = (payload) => {
      if (payload.bets) setAllBets(payload.bets);
      if (payload.userId === currentUser.id) {
        onCashoutDone(payload);
      }
    };

    const onError = (msg) => {
      setErrMsg(msg || 'JetX error');
      setTimeout(() => setErrMsg(''), 3000);
    };

    socket.on('jetx_state', onState);
    socket.on('jetx_wait', onWait);
    socket.on('jetx_tick', onTick);
    socket.on('jetx_crashed', onCrashed);
    socket.on('jetx_bets_update', onBetsUpdate);
    socket.on('jetx_bet_placed', onBetPlaced);
    socket.on('jetx_bet_cancelled', onBetCancelled);
    socket.on('jetx_cashout_done', onCashoutDone);
    socket.on('jetx_cashout_success', onCashoutSuccess);
    socket.on('jetx_error', onError);

    return () => {
      socket.off('jetx_state', onState);
      socket.off('jetx_wait', onWait);
      socket.off('jetx_tick', onTick);
      socket.off('jetx_crashed', onCrashed);
      socket.off('jetx_bets_update', onBetsUpdate);
      socket.off('jetx_bet_placed', onBetPlaced);
      socket.off('jetx_bet_cancelled', onBetCancelled);
      socket.off('jetx_cashout_done', onCashoutDone);
      socket.off('jetx_cashout_success', onCashoutSuccess);
      socket.off('jetx_error', onError);
    };
  }, [socket, currentUser?.id]);

  const handleSlotAction = (idx) => {
    const slot = slots[idx];
    setErrMsg('');
    setEditingSlot(null);

    if (phase === 'waiting') {
      if (slot.placed) {
        socket?.emit('jetx_cancel_bet', { userId: currentUser.id, slot: idx });
      } else {
        if (balance < slot.bet) {
          setErrMsg('Insufficient balance! Please deposit.');
          return;
        }
        sound.playClick();
        socket?.emit('jetx_place_bet', {
          userId: currentUser.id,
          slot: idx,
          amount: slot.bet,
          autoCashout: slot.autoCollect ? slot.collectTarget : null
        });
      }
      return;
    }

    if (phase === 'flying') {
      if (slot.placed && !slot.cashedOut) {
        socket?.emit('jetx_cashout', { userId: currentUser.id, slot: idx });
      } else {
        // Queue for next round (same as Aviator)
        updateSlot(idx, { queued: !slot.queued });
      }
      return;
    }

    // Crashed phase: toggle queue for next round
    updateSlot(idx, { queued: !slot.queued });
  };

  const visibleSlots = fourPanelMode ? slots : slots.slice(0, 2);
  const totalWinPool = allBets.reduce((s, b) => s + (b.winAmount || 0), 0);
  const jetProgress = phase === 'flying' ? Math.min(1, (multiplier - 1) / 5) : phase === 'crashed' ? 0.9 : 0;

  return (
    <div className="max-w-md mx-auto pb-24 bg-[#12141c] text-white select-none min-h-screen">
      {/* Top Strip */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#0b0d12]">
        <button
          onClick={onLeave}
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

      {/* Sky Canvas (Sunset Purple-Pink when Flying, Dark Dusk when Waiting/Crashed) */}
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

        {/* Parachuters when Flying */}
        {phase === 'flying' && (
          <div className="absolute left-6 top-20 opacity-40 pointer-events-none flex gap-3 text-xl">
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
            opacity: phase === 'crashed' ? 0.25 : phase === 'waiting' ? 0.35 : 1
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

        {/* Center Multiplier / Countdown */}
        <div className="relative z-20 flex-1 flex flex-col items-center justify-center pb-3">
          {phase === 'waiting' && (
            <>
              <div className="w-11 h-11 rounded-full border-2 border-white/80 flex items-center justify-center font-mono font-black text-lg mb-1 bg-black/35">
                {waitTimeLeft}
              </div>
              <h2 className="text-2xl font-black text-white drop-shadow">Place a bet</h2>
              <span className="mt-1.5 px-3 py-0.5 rounded-full bg-black/50 border border-white/10 text-[11px] font-bold text-slate-300">
                {allBets.length} Bets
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
                {allBets.length} Bets
              </span>
            </>
          )}

          {phase === 'crashed' && (
            <>
              <div className="text-xl font-black text-white drop-shadow">Flew Away!</div>
              <div className="text-5xl font-black tracking-tight text-[#f43f5e] drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
                {Number(crashPoint || multiplier).toFixed(2)}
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

      {/* 2 or 4 Bet Buttons (Aviator Real-Time Mechanics) */}
      <div className="p-3 bg-[#151822] space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          {visibleSlots.map((slot, idx) => {
            const canCollect = phase === 'flying' && slot.placed && !slot.cashedOut;
            const canCancel = phase === 'waiting' && slot.placed;
            return (
              <div key={slot.id} className="space-y-1.5">
                {canCollect ? (
                  <button
                    onClick={() => handleSlotAction(idx)}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-base font-mono font-black">
                      {(slot.bet * multiplier).toFixed(2)} ৳
                    </span>
                    <span className="text-[11px] font-bold">Collect</span>
                  </button>
                ) : canCancel ? (
                  <button
                    onClick={() => handleSlotAction(idx)}
                    className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-base font-mono font-black">{slot.bet.toFixed(2)} ৳</span>
                    <span className="text-[11px] font-bold">Cancel</span>
                  </button>
                ) : slot.cashedOut ? (
                  <div className="w-full py-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black flex flex-col items-center justify-center">
                    <span className="text-sm font-mono">+{slot.winAmount.toFixed(2)} ৳</span>
                    <span className="text-[10px]">Cashed @ {slot.cashoutMult?.toFixed(2)}x</span>
                  </div>
                ) : slot.queued ? (
                  <button
                    onClick={() => handleSlotAction(idx)}
                    className="w-full py-3.5 rounded-2xl bg-amber-600/30 border border-amber-400 text-amber-200 font-black flex flex-col items-center justify-center cursor-pointer"
                  >
                    <span className="text-sm font-mono">{slot.bet.toFixed(2)} ৳</span>
                    <span className="text-[10px]">Queued (Tap Cancel)</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleSlotAction(idx)}
                    className="w-full py-3.5 rounded-2xl bg-[#fde047] hover:bg-[#fef08a] text-slate-950 font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-base font-mono font-black">{slot.bet.toFixed(2)} ৳</span>
                    <span className="text-[11px] font-bold text-slate-800">
                      {phase === 'waiting' ? 'Bet' : 'Bet (Next Round)'}
                    </span>
                  </button>
                )}

                {/* Edit Amount & Auto Cashout */}
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    disabled={slot.placed}
                    onClick={() => setEditingSlot(editingSlot === idx ? null : idx)}
                    className="text-[10px] text-slate-400 hover:text-yellow-300 font-bold cursor-pointer disabled:opacity-40"
                  >
                    Edit ৳{slot.bet}
                  </button>
                  <label className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.autoCollect}
                      disabled={slot.placed}
                      onChange={e => updateSlot(idx, { autoCollect: e.target.checked })}
                      className="accent-yellow-400"
                    />
                    Auto {slot.collectTarget}x
                  </label>
                </div>

                {editingSlot === idx && !slot.placed && (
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
      </div>

      {/* Bottom Players / Rounds / Top Tabs & Live Table */}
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
            <div className="text-sm font-black text-white">{allBets.length} Bets</div>
            <div className="text-[11px] text-slate-400">Live Round</div>
          </div>
          <div className="text-right">
            <div className="text-sm font-mono font-black text-white">{totalWinPool.toFixed(2)} ৳</div>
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
            <div className="divide-y divide-slate-800/60 max-h-56 overflow-y-auto">
              {(activeTab === 'top'
                ? [...allBets].sort((a, b) => (b.winAmount || 0) - (a.winAmount || 0))
                : allBets
              ).slice(0, 15).map((p, idx) => (
                <div key={p.id || idx} className="grid grid-cols-4 py-2 px-1 items-center font-mono text-[11px]">
                  <span className="text-slate-200 font-sans font-bold truncate">{p.username}</span>
                  <span className="text-slate-300">{Number(p.amount).toFixed(2)} ৳</span>
                  <span className="text-slate-300">{p.cashoutMultiplier ? `${p.cashoutMultiplier}x` : '--'}</span>
                  <span className={`text-right font-bold ${p.winAmount > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {p.winAmount > 0 ? `${p.winAmount.toFixed(2)} ৳` : '--'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
