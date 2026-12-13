import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Volume2, VolumeX, Info, X, Coins } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const INITIAL_HISTORY = [2.07, 1.07, 8.05, 1.15, 3.82, 34.56, 1.44, 5.12];

export default function JetXView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'flying' | 'crashed'
  const [multiplier, setMultiplier] = useState(1.0);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState('players');
  const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 8));
  const [errMsg, setErrMsg] = useState('');
  const [winToast, setWinToast] = useState('');

  // Two stacked SmartSoft-style bet panels
  const [slots, setSlots] = useState([
    { id: 1, bet: 20, autoBet: false, autoCollect: false, collectTarget: 2.0, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 },
    { id: 2, bet: 50, autoBet: false, autoCollect: false, collectTarget: 3.0, status: 'idle', roundId: null, crashPoint: null, cashedAt: null, winAmount: 0 }
  ]);

  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const timerRef = useRef(null);
  const multRef = useRef(1.0);
  const flightCrashRef = useRef(2.0);

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
    const clk = setInterval(() => setClock(new Date().toTimeString().slice(0, 8)), 1000);
    return () => {
      clearInterval(clk);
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
        i === idx ? { ...s, bet: Math.max(10, Math.min(10000, +(s.bet + delta).toFixed(2))) } : s
      )
    );
  };

  const adjustTarget = (idx, delta) => {
    setSlots(prev =>
      prev.map((s, i) =>
        i === idx ? { ...s, collectTarget: Math.max(1.1, +(s.collectTarget + delta).toFixed(2)) } : s
      )
    );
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
      setWinToast(`Collected +৳${res.winAmount.toFixed(2)} @ ${mVal.toFixed(2)}x`);
      if (soundEnabled) sound.playWin();
      try { confetti({ particleCount: 55, spread: 55, origin: { y: 0.45 } }); } catch {}
      if (onBalanceChange) onBalanceChange();
    } catch (err) {
      updateSlot(idx, { status: 'crashed' });
      setErrMsg(err.message || `Jet #${idx + 1} crashed before collect!`);
    }
  };

  const startFlightWithSlots = async (indicesToBet) => {
    if (phase === 'flying') return;
    setErrMsg('');
    setWinToast('');

    const totalCost = indicesToBet.reduce((sum, idx) => sum + slotsRef.current[idx].bet, 0);
    if (balance < totalCost) {
      setErrMsg(`Insufficient balance! Need ৳${totalCost.toFixed(2)}.`);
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
      if (soundEnabled) sound.playClick();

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
      setErrMsg(err.message || 'Failed to start JetX.');
    }
  };

  const jetProgress = phase === 'flying' ? Math.min(1, (multiplier - 1) / 6) : phase === 'crashed' ? 0.85 : 0;

  return (
    <div className="max-w-md mx-auto px-2 pb-24 space-y-2 text-white select-none bg-[#0d1017] min-h-screen">
      {/* SmartSoft Top Strip */}
      <div className="flex items-center justify-between pt-1.5 px-1 text-[10px] text-slate-400 font-bold tracking-wider">
        <span>SMARTSOFT <span className="font-normal text-slate-500">GAMING</span></span>
        <span className="font-mono text-slate-300">{clock}</span>
      </div>

      {/* JetX Header Bar (Matching Screenshot) */}
      <div className="flex items-center justify-between px-1 py-1">
        <div className="text-2xl font-black italic tracking-tight leading-none">
          <span className="text-white">Jet</span>
          <span className="text-[#facc15]">X</span>
        </div>

        <button
          onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
          className="flex items-center gap-1.5 cursor-pointer"
        >
          <Coins className="w-4 h-4 text-[#facc15]" />
          <span className="font-mono font-black text-sm text-[#facc15]">
            {balance.toFixed(2)} BDT
          </span>
        </button>

        <div className="flex items-center gap-2 text-slate-400">
          <Info className="w-4 h-4" />
          <button onClick={() => setSoundEnabled(!soundEnabled)} className="cursor-pointer hover:text-white">
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={() => {
              if (timerRef.current) clearInterval(timerRef.current);
              onLeave();
            }}
            className="cursor-pointer hover:text-white"
            title="Exit JetX"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Deep Starry Space Canvas with Ringed Planet & Neon Green Multiplier */}
      <div className="relative h-52 rounded-2xl overflow-hidden border border-slate-800/80 bg-[radial-gradient(circle_at_center,#141926_0%,#080a10_75%,#040508_100%)] flex flex-col items-center justify-center">
        {/* Stars + Ringed Planet */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-6 left-10 w-1 h-1 bg-white/70 rounded-full" />
          <div className="absolute top-12 right-16 w-1 h-1 bg-yellow-200/80 rounded-full animate-pulse" />
          <div className="absolute bottom-8 left-12 w-1 h-1 bg-amber-300/60 rounded-full" />
          <div className="absolute bottom-14 right-24 w-0.5 h-0.5 bg-white/70 rounded-full" />
          {/* Ringed Planet */}
          <div className="absolute bottom-7 left-1/2 translate-x-4 w-12 h-12 rounded-full bg-gradient-to-br from-slate-600/35 to-slate-900/60 border border-slate-500/20">
            <div className="absolute top-1/2 -left-3 -right-3 h-2 border border-slate-400/25 rounded-full rotate-[22deg]" />
          </div>
        </div>

        {/* Supersonic Jet */}
        <div
          className="absolute right-8 top-10 z-10 transition-all duration-150"
          style={{
            transform:
              phase === 'flying'
                ? `translate(${-25 + jetProgress * 22}px, ${15 - jetProgress * 18}px) rotate(-18deg) scale(1.05)`
                : phase === 'crashed'
                ? 'translate(0px, -10px) rotate(15deg) scale(0.75)'
                : 'translate(-40px, 30px) rotate(-14deg)'
          }}
        >
          {phase === 'crashed' ? (
            <div className="text-4xl animate-ping">💥</div>
          ) : (
            <svg viewBox="0 0 180 75" className="w-28 h-12 drop-shadow-[0_6px_16px_rgba(250,204,21,0.35)]">
              {phase === 'flying' && (
                <ellipse cx="22" cy="46" rx="20" ry="5" fill="#e2e8f0" opacity="0.85" />
              )}
              <polygon points="32,42 20,20 44,40" fill="#eab308" />
              <polygon points="34,46 146,28 172,34 140,46" fill="#e2e8f0" />
              <polygon points="126,31 172,34 146,41 118,41" fill="#facc15" />
              <polygon points="44,42 132,30 138,35 50,46" fill="#facc15" />
              <polygon points="104,32 132,29 124,36 98,37" fill="#0f172a" />
            </svg>
          )}
        </div>

        {/* Neon Green Center Multiplier */}
        <div className="relative z-10 text-center">
          <div
            className={`text-5xl font-black tracking-tight drop-shadow-[0_0_20px_rgba(34,197,94,0.35)] ${
              phase === 'crashed' ? 'text-rose-500' : 'text-[#22c55e]'
            }`}
          >
            {multiplier.toFixed(2)}
            <span className="italic ml-1">x</span>
          </div>
          {phase === 'crashed' && (
            <span className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 text-[10px] font-black uppercase">
              Crashed
            </span>
          )}
        </div>

        {winToast && (
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-black shadow-lg whitespace-nowrap">
            {winToast}
          </div>
        )}
      </div>

      {errMsg && (
        <div className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs text-center font-bold">
          {errMsg}
        </div>
      )}

      {/* TWO STACKED SMARTSOFT BET PANELS */}
      <div className="space-y-2">
        {slots.map((slot, idx) => {
          const isFlying = slot.status === 'flying';
          const isCashed = slot.status === 'cashed';
          return (
            <div
              key={slot.id}
              className="bg-[#161a23] border border-slate-800 rounded-2xl p-2.5 space-y-2 shadow-lg"
            >
              {/* Top Row: Bet AUTO | Collect AUTO */}
              <div className="flex items-center justify-between text-xs px-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-200">Bet</span>
                  <span className="text-[10px] font-bold text-slate-400">AUTO</span>
                  <button
                    type="button"
                    onClick={() => updateSlot(idx, { autoBet: !slot.autoBet })}
                    className={`w-8 h-4 rounded-full p-0.5 transition cursor-pointer ${
                      slot.autoBet ? 'bg-yellow-400' : 'bg-slate-700'
                    }`}
                  >
                    <div className={`w-3 h-3 rounded-full bg-white transition-transform ${slot.autoBet ? 'translate-x-4' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-200">Collect</span>
                  <span className="text-[10px] font-bold text-slate-400">AUTO</span>
                  <button
                    type="button"
                    onClick={() => updateSlot(idx, { autoCollect: !slot.autoCollect })}
                    className={`w-8 h-4 rounded-full p-0.5 transition cursor-pointer ${
                      slot.autoCollect ? 'bg-emerald-400' : 'bg-slate-700'
                    }`}
                  >
                    <div className={`w-3 h-3 rounded-full bg-white transition-transform ${slot.autoCollect ? 'translate-x-4' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Steppers Row */}
              <div className="grid grid-cols-2 gap-2">
                {/* Bet Amount Stepper */}
                <div className="flex items-center justify-between bg-[#0e1118] border border-slate-800 rounded-xl px-2.5 py-2">
                  <button
                    onClick={() => adjustBet(idx, -10)}
                    disabled={phase === 'flying'}
                    className="text-slate-400 hover:text-white font-black text-base px-1 cursor-pointer disabled:opacity-40"
                  >−</button>
                  <span className="font-mono font-black text-sm text-[#facc15]">{slot.bet.toFixed(2)}</span>
                  <button
                    onClick={() => adjustBet(idx, 10)}
                    disabled={phase === 'flying'}
                    className="text-slate-400 hover:text-white font-black text-base px-1 cursor-pointer disabled:opacity-40"
                  >+</button>
                </div>

                {/* Collect Multiplier Stepper */}
                <div className="flex items-center justify-between bg-[#0e1118] border border-slate-800 rounded-xl px-2.5 py-2">
                  <button
                    onClick={() => adjustTarget(idx, -0.5)}
                    className="text-slate-400 hover:text-white font-black text-base px-1 cursor-pointer"
                  >−</button>
                  <span className="font-mono font-black text-sm text-[#facc15]">{slot.collectTarget.toFixed(2)}</span>
                  <button
                    onClick={() => adjustTarget(idx, 0.5)}
                    className="text-slate-400 hover:text-white font-black text-base px-1 cursor-pointer"
                  >+</button>
                </div>
              </div>

              {/* Quick Bets (2x2) + Big Yellow Place Your Bet Button */}
              <div className="grid grid-cols-2 gap-2 items-stretch">
                <div className="grid grid-cols-2 gap-1.5">
                  {[20, 50, 100].map(amt => (
                    <button
                      key={amt}
                      onClick={() => updateSlot(idx, { bet: amt })}
                      disabled={phase === 'flying'}
                      className="py-1.5 rounded-lg bg-[#242a38] hover:bg-[#2f3647] text-xs font-mono font-bold text-slate-200 cursor-pointer disabled:opacity-40"
                    >
                      {amt.toFixed(2)}
                    </button>
                  ))}
                  <button
                    onClick={() => updateSlot(idx, { bet: Math.max(10, Math.floor(balance)) })}
                    disabled={phase === 'flying' || balance < 10}
                    className="py-1.5 rounded-lg bg-[#242a38] hover:bg-[#2f3647] text-[11px] font-black text-slate-200 cursor-pointer disabled:opacity-40"
                  >
                    ALL IN
                  </button>
                </div>

                {isFlying ? (
                  <button
                    onClick={() => cashoutSlot(idx, multRef.current)}
                    className="rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-sm leading-tight">Collect</span>
                    <span className="text-xs font-mono font-black">৳{(slot.bet * multiplier).toFixed(2)}</span>
                  </button>
                ) : isCashed ? (
                  <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black flex flex-col items-center justify-center text-xs">
                    <span>Collected @ {slot.cashedAt?.toFixed(2)}x</span>
                    <span className="font-mono">+৳{slot.winAmount.toFixed(2)}</span>
                  </div>
                ) : (
                  <button
                    onClick={() => startFlightWithSlots([idx])}
                    disabled={phase === 'flying'}
                    className="rounded-xl bg-gradient-to-b from-[#fde047] to-[#eab308] hover:brightness-105 disabled:opacity-45 text-slate-950 font-black shadow-lg flex flex-col items-center justify-center cursor-pointer active:scale-95 transition"
                  >
                    <span className="text-sm leading-tight">Place your bet</span>
                    <span className="text-[10px] font-bold opacity-80">৳{slot.bet.toFixed(2)}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Dual Launch Helper */}
        {phase !== 'flying' && (
          <button
            onClick={() => startFlightWithSlots([0, 1])}
            className="w-full py-2.5 rounded-xl bg-[#242a38] hover:bg-[#2e3648] border border-yellow-400/30 text-[#facc15] font-black text-xs cursor-pointer"
          >
            Place Both Bets Together (৳{(slots[0].bet + slots[1].bet).toFixed(2)})
          </button>
        )}
      </div>

      {/* Bottom Players / History / My Bets Table */}
      <div className="bg-[#12151d] border border-slate-800/80 rounded-2xl overflow-hidden text-[11px]">
        <div className="grid grid-cols-4 px-3 py-2 text-slate-500 font-bold border-b border-slate-800/80">
          <span>User</span>
          <span>Bet</span>
          <span>Collect</span>
          <span className="text-right">Win</span>
        </div>
        {activeTab === 'history' ? (
          <div className="p-2.5 flex flex-wrap gap-1.5">
            {history.map((h, i) => (
              <span
                key={i}
                className={`px-2 py-0.5 rounded-md font-mono font-black ${
                  h >= 2 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {Number(h).toFixed(2)}x
              </span>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/50">
            {[
              { u: 'R****7', b: '500.00 BDT', c: '2.45x', w: '1225.00' },
              { u: 'T****2', b: '200.00 BDT', c: '1.80x', w: '360.00' },
              { u: 'S****9', b: '100.00 BDT', c: '--', w: '--' }
            ].map((row, idx) => (
              <div key={idx} className="grid grid-cols-4 px-3 py-1.5 font-mono text-slate-300">
                <span>{row.u}</span>
                <span>{row.b}</span>
                <span className={row.c !== '--' ? 'text-emerald-400' : ''}>{row.c}</span>
                <span className="text-right text-amber-300">{row.w}</span>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-5 border-t border-slate-800 bg-[#0d1017] text-[11px] font-bold">
          {[
            { id: 'players', label: 'Players' },
            { id: 'history', label: 'History' },
            { id: 'mybets', label: 'My bets' },
            { id: 'chat', label: 'Chat' },
            { id: 'stats', label: 'Statistics' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`py-2.5 text-center cursor-pointer border-b-2 transition ${
                activeTab === t.id
                  ? 'border-[#facc15] text-white'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
