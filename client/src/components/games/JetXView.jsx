import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

export default function JetXView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [betAmount, setBetAmount] = useState(100);
  const [autoCashout, setAutoCashout] = useState(false);
  const [autoTarget, setAutoTarget] = useState(2.0);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'flying' | 'crashed' | 'cashed'
  const [multiplier, setMultiplier] = useState(1.0);
  const [roundId, setRoundId] = useState(null);
  const [crashPoint, setCrashPoint] = useState(null);
  const [history, setHistory] = useState([2.75, 1.31, 2.49, 1.55, 7.71]);
  const [winMsg, setWinMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const timerRef = useRef(null);
  const multRef = useRef(1.0);

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentUser?.balance]);

  const handleStartFlight = async () => {
    if (phase === 'flying') return;
    if (balance < betAmount) {
      setErrMsg('Insufficient balance! Please deposit.');
      return;
    }
    setErrMsg('');
    setWinMsg('');
    try {
      const res = await apiFetch('/api/casino/jetx/start', {
        method: 'POST',
        body: JSON.stringify({ betAmount })
      });
      setBalance(res.newBalance);
      setRoundId(res.roundId);
      setCrashPoint(res.crashPoint);
      setMultiplier(1.0);
      multRef.current = 1.0;
      setPhase('flying');
      if (soundEnabled()) sound.playClick();

      const startTs = Date.now();
      timerRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTs) / 1000;
        const nextM = +(Math.pow(Math.E, 0.14 * elapsed)).toFixed(2);
        if (nextM >= res.crashPoint) {
          clearInterval(timerRef.current);
          setMultiplier(res.crashPoint);
          setPhase('crashed');
          setHistory(h => [res.crashPoint, ...h].slice(0, 10));
          if (onBalanceChange) onBalanceChange();
        } else {
          multRef.current = nextM;
          setMultiplier(nextM);
          if (autoCashout && nextM >= autoTarget) {
            clearInterval(timerRef.current);
            performCashout(res.roundId, nextM);
          }
        }
      }, 60);
    } catch (err) {
      setErrMsg(err.message || 'Failed to launch JetX.');
    }
  };

  const soundEnabled = () => true;

  const performCashout = async (rId, mVal) => {
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const res = await apiFetch('/api/casino/jetx/cashout', {
        method: 'POST',
        body: JSON.stringify({ roundId: rId, multiplier: mVal })
      });
      setBalance(res.newBalance);
      setPhase('cashed');
      setWinMsg(`🎉 Cashed Out +${res.winAmount.toFixed(2)} BDT @ ${mVal.toFixed(2)}x!`);
      setHistory(h => [mVal, ...h].slice(0, 10));
      sound.playWin();
      try { confetti({ particleCount: 60, spread: 55 }); } catch {}
      if (onBalanceChange) onBalanceChange();
    } catch (err) {
      setPhase('crashed');
      setErrMsg(err.message || 'Crashed before cashout!');
    }
  };

  return (
    <div className="max-w-md mx-auto px-2 sm:px-4 pb-24 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            if (timerRef.current) clearInterval(timerRef.current);
            onLeave();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <span className="text-lg font-black italic tracking-tight text-white">
          Jet<span className="text-yellow-400">X</span>
        </span>

        <button
          onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-white cursor-pointer"
        >
          {balance.toFixed(2)} BDT
        </button>
      </div>

      {/* History Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {history.map((h, i) => (
          <span
            key={i}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-black shrink-0 ${
              h >= 2 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-300'
            }`}
          >
            {Number(h).toFixed(2)}x
          </span>
        ))}
      </div>

      {/* Sky Canvas Card (Matching JetX Screenshot) */}
      <div className="relative h-60 rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl bg-gradient-to-b from-[#2b3048] via-[#4b425c] to-[#7c5860] flex flex-col items-center justify-center">
        {/* Jet SVG */}
        <div
          className={`transition-transform duration-300 ${
            phase === 'flying' ? 'translate-y-[-14px] scale-110' : phase === 'crashed' ? 'opacity-30 scale-75' : ''
          }`}
        >
          <svg viewBox="0 0 180 70" className="w-36 h-16 drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]">
            <polygon points="15,42 155,20 175,26 140,42" fill="#facc15" />
            <polygon points="35,38 145,22 158,28 50,42" fill="#ffffff" />
            <polygon points="120,25 142,22 135,30" fill="#0f172a" />
            <polygon points="5,42 25,22 35,40" fill="#eab308" />
            {phase === 'flying' && (
              <ellipse cx="8" cy="42" rx="14" ry="4" fill="#fb923c" opacity="0.9" />
            )}
          </svg>
        </div>

        <div className={`text-5xl font-black font-mono tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)] ${
          phase === 'crashed' ? 'text-rose-400' : phase === 'cashed' ? 'text-emerald-300' : 'text-white'
        }`}>
          {multiplier.toFixed(2)}x
        </div>

        {phase === 'crashed' && (
          <span className="mt-1 px-3 py-0.5 rounded-full bg-rose-600/80 text-white text-xs font-black uppercase">
            Exploded!
          </span>
        )}
        {winMsg && (
          <span className="mt-2 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-black">
            {winMsg}
          </span>
        )}
      </div>

      {errMsg && (
        <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs text-center font-bold">
          {errMsg}
        </div>
      )}

      {/* JetX Yellow Bet Panel (Matching Screenshot) */}
      <div className="bg-[#181a22] border border-slate-800 rounded-3xl p-4 space-y-3 shadow-xl">
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-slate-300 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={autoCashout}
              onChange={(e) => setAutoCashout(e.target.checked)}
              className="accent-yellow-400"
            />
            <span>Auto cashout</span>
          </label>
          {autoCashout && (
            <input
              type="number"
              step="0.1"
              min="1.1"
              value={autoTarget}
              onChange={(e) => setAutoTarget(parseFloat(e.target.value) || 2.0)}
              className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-yellow-400 text-right"
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 items-stretch">
          <div className="space-y-2">
            <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2">
              <button
                onClick={() => setBetAmount(b => Math.max(10, b - 10))}
                disabled={phase === 'flying'}
                className="w-6 h-6 rounded-lg bg-slate-800 text-white font-black text-xs cursor-pointer"
              >-</button>
              <span className="font-mono font-black text-white text-sm">{betAmount.toFixed(2)}</span>
              <button
                onClick={() => setBetAmount(b => Math.min(10000, b + 50))}
                disabled={phase === 'flying'}
                className="w-6 h-6 rounded-lg bg-slate-800 text-white font-black text-xs cursor-pointer"
              >+</button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[100, 200, 500, 1000].map(v => (
                <button
                  key={v}
                  onClick={() => setBetAmount(v)}
                  disabled={phase === 'flying'}
                  className="py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300 hover:text-white cursor-pointer"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {phase === 'flying' ? (
            <button
              onClick={() => performCashout(roundId, multRef.current)}
              className="rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 font-black text-sm shadow-lg flex flex-col items-center justify-center cursor-pointer"
            >
              <span>Cash Out</span>
              <span className="font-mono text-xs">{(betAmount * multiplier).toFixed(2)} BDT</span>
            </button>
          ) : (
            <button
              onClick={handleStartFlight}
              className="rounded-2xl bg-[#facc15] hover:bg-[#fde047] text-slate-950 font-black text-sm shadow-lg flex flex-col items-center justify-center cursor-pointer"
            >
              <span>{betAmount.toFixed(2)} BDT</span>
              <span className="text-xs font-bold">Bet</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
