import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX, Zap, RotateCw } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const BET_OPTIONS = [3, 5, 10, 20, 50, 100, 200, 500];

function ReelSymbol({ type }) {
  if (type === '777_FIRE') {
    return (
      <svg viewBox="0 0 90 70" className="w-full h-16 drop-shadow-[0_4px_8px_rgba(239,68,68,0.85)]">
        <defs>
          <linearGradient id="fire777" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        </defs>
        <path d="M12,56 Q20,12 45,10 Q70,12 78,56 Q60,46 45,58 Q30,46 12,56 Z" fill="#dc2626" opacity="0.28" />
        <text x="45" y="48" textAnchor="middle" fill="url(#fire777)" stroke="#7f1d1d" strokeWidth="2.5" fontSize="34" fontWeight="900" fontStyle="italic">
          777
        </text>
      </svg>
    );
  }
  if (type === '777_RED') {
    return (
      <svg viewBox="0 0 90 70" className="w-full h-16 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]">
        <defs>
          <linearGradient id="red777" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fca5a5" />
            <stop offset="40%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>
        <text x="45" y="48" textAnchor="middle" fill="url(#red777)" stroke="#fde047" strokeWidth="1.5" fontSize="33" fontWeight="900" fontStyle="italic">
          777
        </text>
      </svg>
    );
  }
  if (type === '7_SINGLE') {
    return (
      <svg viewBox="0 0 80 70" className="w-full h-16 drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]">
        <defs>
          <linearGradient id="gold7" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <text x="40" y="52" textAnchor="middle" fill="url(#gold7)" stroke="#78350f" strokeWidth="2" fontSize="46" fontWeight="900" fontStyle="italic">
          7
        </text>
      </svg>
    );
  }
  if (type === 'BAR_GREEN') {
    return (
      <div className="px-2.5 py-1.5 rounded-lg bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-900 border-2 border-emerald-200 text-white font-black text-sm tracking-widest shadow-[0_4px_8px_rgba(0,0,0,0.45),inset_0_1px_2px_rgba(255,255,255,0.6)]">
        BAR
      </div>
    );
  }
  if (type === 'BAR_BLUE') {
    return (
      <div className="px-2.5 py-1.5 rounded-lg bg-gradient-to-b from-sky-400 via-blue-600 to-indigo-900 border-2 border-cyan-200 text-white font-black text-sm tracking-widest shadow-[0_4px_8px_rgba(0,0,0,0.45),inset_0_1px_2px_rgba(255,255,255,0.6)]">
        BAR
      </div>
    );
  }
  if (type === '10x' || type === '5x' || type === '2x') {
    const bg =
      type === '10x'
        ? 'from-yellow-300 via-orange-500 to-red-700 border-yellow-200'
        : type === '5x'
        ? 'from-cyan-300 via-blue-500 to-indigo-800 border-cyan-200'
        : 'from-lime-300 via-emerald-500 to-green-800 border-lime-200';
    return (
      <div className={`w-12 h-12 rounded-full bg-gradient-to-b ${bg} border-2 flex items-center justify-center font-black text-white text-base shadow-[0_4px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.7)]`}>
        {type}
      </div>
    );
  }
  if (type === '$$+' || type === '$+') {
    return (
      <div className="w-12 h-12 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-700 border-2 border-yellow-100 flex items-center justify-center font-black text-red-800 text-sm shadow-[0_4px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.8)]">
        {type}
      </div>
    );
  }
  if (type === 'RESPIN') {
    return (
      <div className="px-2 py-1.5 rounded-lg bg-gradient-to-b from-fuchsia-500 via-purple-600 to-rose-700 border-2 border-yellow-300 text-white font-black text-[10px] tracking-wider shadow-[0_4px_10px_rgba(168,85,247,0.6)]">
        RESPIN
      </div>
    );
  }
  return <span className="text-slate-400 font-bold text-xs">—</span>;
}

export default function Crazy777View({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [reels, setReels] = useState(['777_FIRE', '777_RED', 'BAR_BLUE']);
  const [bonusReel, setBonusReel] = useState('RESPIN');
  const [betIndex, setBetIndex] = useState(2);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningReels, setSpinningReels] = useState([false, false, false, false]);
  const [landedReel, setLandedReel] = useState(-1);
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [lastWin, setLastWin] = useState(0);
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [autoSpin, setAutoSpin] = useState(false);
  const [turboMode, setTurboMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
  }, [currentUser?.balance]);

  const betAmount = BET_OPTIONS[betIndex];

  const handleSpin = async () => {
    if (isSpinning) return;
    if (balance < betAmount) {
      setErrorMsg('Insufficient balance! Please deposit.');
      setAutoSpin(false);
      return;
    }

    setErrorMsg('');
    setBannerMsg('');
    setLastWin(0);
    setIsSpinning(true);
    const activeSpin = [true, true, true, true];
    setSpinningReels([...activeSpin]);
    if (soundEnabled) sound.playSlotSpin();

    const MAIN_SYMS = ['777_FIRE', '777_RED', '7_SINGLE', 'BAR_GREEN', 'BAR_BLUE'];
    const BONUS_SYMS = ['NONE', '2x', '5x', '10x', '$+', '$$+', 'RESPIN'];
    const cycleTimer = setInterval(() => {
      setReels(prev => prev.map((s, idx) => (activeSpin[idx] ? MAIN_SYMS[Math.floor(Math.random() * MAIN_SYMS.length)] : s)));
      if (activeSpin[3]) {
        setBonusReel(BONUS_SYMS[Math.floor(Math.random() * BONUS_SYMS.length)]);
      }
    }, 75);

    const spinDelay = turboMode ? 120 : 280;
    try {
      const [res] = await Promise.all([
        apiFetch('/api/casino/crazy777/spin', {
          method: 'POST',
          body: JSON.stringify({ betAmount })
        }),
        new Promise(r => setTimeout(r, spinDelay))
      ]);

      const finalReels = res.reels || reels;
      const finalBonus = res.bonusReel || 'NONE';
      const stepDelay = turboMode ? 70 : 165;

      for (let i = 0; i < 3; i++) {
        activeSpin[i] = false;
        setSpinningReels([...activeSpin]);
        setLandedReel(i);
        setReels(prev => prev.map((val, idx) => (idx === i ? finalReels[i] : val)));
        if (soundEnabled) sound.playClick();
        await new Promise(r => setTimeout(r, stepDelay));
      }
      // Extra suspense before 4th multiplier reel locks
      await new Promise(r => setTimeout(r, turboMode ? 60 : 140));
      activeSpin[3] = false;
      setSpinningReels([...activeSpin]);
      setLandedReel(3);
      setBonusReel(finalBonus);
      if (soundEnabled) sound.playClick();
      clearInterval(cycleTimer);
      setTimeout(() => setLandedReel(-1), 160);

      setBalance(res.newBalance);
      setLastWin(res.totalWin || 0);
      if (onBalanceChange) onBalanceChange();

      if (res.totalWin > 0) {
        setBannerMsg(`BIG WIN! +৳${res.totalWin.toFixed(2)}`);
        if (soundEnabled) sound.playWin();
        if (res.totalWin >= betAmount * 5) {
          try { confetti({ particleCount: 70, spread: 60 }); } catch {}
        }
      }
    } catch (err) {
      clearInterval(cycleTimer);
      setSpinningReels([false, false, false, false]);
      setLandedReel(-1);
      setErrorMsg(err.message || 'Spin failed.');
      setAutoSpin(false);
    } finally {
      setIsSpinning(false);
    }
  };

  useEffect(() => {
    if (autoSpin && !isSpinning) {
      const t = setTimeout(() => {
        if (autoSpinRef.current) handleSpin();
      }, turboMode ? 350 : 800);
      return () => clearTimeout(t);
    }
  }, [autoSpin, isSpinning]);

  return (
    <div className="max-w-md mx-auto px-2 sm:px-4 pb-24">
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => { setAutoSpin(false); onLeave(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <span className="text-xs font-black px-3 py-1 rounded-full bg-gradient-to-r from-red-700 to-amber-600 text-yellow-200 border border-yellow-400/50 shadow">
          JILI • Crazy 777
        </span>
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>
      </div>

      {/* Vegas Crazy 777 Cabinet */}
      <div className="rounded-3xl bg-gradient-to-b from-[#5a0618] via-[#2b030c] to-[#120206] border-2 border-amber-400/70 shadow-[0_20px_50px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Neon Marquee Header with Bulb Dots */}
        <div className="relative bg-gradient-to-r from-red-950 via-red-700 to-red-950 py-2.5 px-4 text-center border-b-2 border-yellow-400 shadow-inner">
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-300 animate-ping" />
            <h2 className="text-2xl font-black italic tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-yellow-300 to-orange-500 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              Crazy 777
            </h2>
            <span className="w-2 h-2 rounded-full bg-yellow-300 animate-ping" />
          </div>
        </div>

        {/* Digital Paytable Board */}
        <div className="p-2.5 bg-[#360512] border-b border-rose-800/60 grid grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="bg-black/55 rounded-xl p-2 border border-amber-500/30 space-y-1">
            <div className="flex justify-between"><span className="text-orange-400 font-black">777🔥 ×3</span><span className="text-yellow-300 font-black">25x</span></div>
            <div className="flex justify-between"><span className="text-red-400 font-black">777 ×3</span><span className="text-yellow-300 font-black">10x</span></div>
            <div className="flex justify-between"><span className="text-emerald-400 font-black">BAR ×3</span><span className="text-yellow-300 font-black">4x</span></div>
          </div>
          <div className="bg-black/55 rounded-xl p-2 border border-amber-500/30 space-y-1">
            <div className="flex justify-between text-amber-300 font-black"><span>Multiple</span><span>10x / 5x / 2x</span></div>
            <div className="flex justify-between text-yellow-400 font-black"><span>Bonus</span><span>$$+ / $+</span></div>
            <div className="flex justify-between text-purple-300 font-black"><span>Special</span><span>RESPIN</span></div>
          </div>
        </div>

        {/* 3D Cylindrical Slot Drum */}
        <div className="relative p-3 bg-[radial-gradient(circle_at_center,#430916_0%,#140207_100%)]">
          {/* Payline Arrows */}
          <div className="relative flex items-center">
            <span className="text-yellow-400 font-black text-xs mr-1">▶</span>
            <div className="flex-1 grid grid-cols-4 gap-1.5 bg-gradient-to-b from-amber-700 via-yellow-400 to-amber-800 p-1.5 rounded-2xl border-2 border-yellow-200/80 shadow-[0_8px_25px_rgba(0,0,0,0.8)]">
              {reels.map((sym, idx) => (
                <div
                  key={idx}
                  className={`relative h-24 rounded-xl bg-gradient-to-b from-slate-300 via-white to-slate-300 border border-slate-400 flex items-center justify-center shadow-[inset_0_10px_14px_rgba(0,0,0,0.28),inset_0_-10px_14px_rgba(0,0,0,0.28)] transition-all duration-150 ${
                    spinningReels[idx] ? 'blur-[1.5px] opacity-80 scale-95' : landedReel === idx ? 'translate-y-1.5 scale-105' : 'opacity-100 scale-100'
                  }`}
                >
                  <ReelSymbol type={sym} />
                </div>
              ))}
              {/* 4th Special Multiplier Reel */}
              <div
                className={`relative h-24 rounded-xl bg-gradient-to-b from-amber-200 via-yellow-50 to-amber-300 border-2 border-amber-600 flex items-center justify-center shadow-[inset_0_10px_14px_rgba(120,53,15,0.25),inset_0_-10px_14px_rgba(120,53,15,0.25)] transition-all duration-150 ${
                  spinningReels[3] ? 'blur-[1.5px] opacity-80 scale-95' : landedReel === 3 ? 'translate-y-1.5 scale-105' : 'opacity-100 scale-100'
                }`}
              >
                <ReelSymbol type={bonusReel} />
              </div>
            </div>
            <span className="text-yellow-400 font-black text-xs ml-1">◀</span>
          </div>

          <div className="h-7 flex items-center justify-center mt-2.5">
            {errorMsg ? (
              <span className="text-xs font-bold text-rose-400">{errorMsg}</span>
            ) : bannerMsg ? (
              <span className="px-3 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-400/60 text-sm font-black text-yellow-300 animate-bounce">{bannerMsg}</span>
            ) : (
              <span className="text-xs font-bold text-amber-300">WIN: ৳{lastWin.toFixed(2)}</span>
            )}
          </div>
        </div>

        {/* Bottom Green JILI Control Deck */}
        <div className="bg-[#111318] px-3 py-3 border-t border-amber-500/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-full px-2 py-1">
              <button
                onClick={() => setBetIndex(i => Math.max(0, i - 1))}
                disabled={isSpinning || betIndex === 0}
                className="w-6 h-6 rounded-full bg-slate-800 text-white font-black text-xs disabled:opacity-40 cursor-pointer"
              >-</button>
              <span className="px-2 text-xs font-black text-white font-mono">Bet {betAmount}</span>
              <button
                onClick={() => setBetIndex(i => Math.min(BET_OPTIONS.length - 1, i + 1))}
                disabled={isSpinning || betIndex === BET_OPTIONS.length - 1}
                className="w-6 h-6 rounded-full bg-slate-800 text-white font-black text-xs disabled:opacity-40 cursor-pointer"
              >+</button>
            </div>

            {/* Iconic Green JILI Spin Button */}
            <button
              onClick={handleSpin}
              disabled={isSpinning}
              className={`w-16 h-16 rounded-full font-black border-3 border-lime-200 shadow-[0_0_20px_rgba(132,204,22,0.7)] flex flex-col items-center justify-center transition transform active:scale-90 cursor-pointer ${
                isSpinning ? 'bg-slate-700 text-slate-400' : 'bg-gradient-to-b from-lime-300 via-green-500 to-emerald-700 text-slate-950'
              }`}
            >
              <RotateCw className={`w-6 h-6 stroke-[2.8] ${isSpinning ? 'animate-spin' : ''}`} />
              <span className="text-[9px] font-black leading-none mt-0.5">JILI</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setAutoSpin(!autoSpin)}
                className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
                  autoSpin ? 'bg-emerald-500/30 border-emerald-400 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                <RotateCw className={`w-4 h-4 ${autoSpin ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setTurboMode(!turboMode)}
                className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
                  turboMode ? 'bg-amber-500/30 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                <Zap className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
            className="flex items-center justify-between pt-1.5 border-t border-slate-800 text-[11px] cursor-pointer"
          >
            <span className="text-amber-300 font-bold">Balance: <strong className="text-white font-mono">৳{balance.toFixed(2)}</strong></span>
            <span className="text-slate-400">{turboMode ? 'Turbo ON' : 'Press turbo spin'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
