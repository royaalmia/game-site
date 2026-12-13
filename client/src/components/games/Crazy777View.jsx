import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX, Zap, RotateCw } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const BET_OPTIONS = [3, 5, 10, 20, 50, 100, 200, 500];

function ReelSymbol({ type }) {
  if (type === '777_FIRE') {
    return (
      <div className="flex items-center justify-center font-black text-2xl sm:text-3xl tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-orange-500 to-red-600 drop-shadow-[0_2px_6px_rgba(239,68,68,0.9)]">
        777🔥
      </div>
    );
  }
  if (type === '777_RED') {
    return (
      <div className="font-black text-2xl sm:text-3xl text-red-600 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
        777
      </div>
    );
  }
  if (type === '7_SINGLE') {
    return (
      <div className="font-black text-3xl sm:text-4xl text-amber-500 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
        7
      </div>
    );
  }
  if (type === 'BAR_GREEN') {
    return (
      <div className="px-2.5 py-1 rounded-md bg-emerald-600 border-2 border-emerald-300 text-white font-black text-sm tracking-widest shadow">
        BAR
      </div>
    );
  }
  if (type === 'BAR_BLUE') {
    return (
      <div className="px-2.5 py-1 rounded-md bg-blue-600 border-2 border-cyan-300 text-white font-black text-sm tracking-widest shadow">
        BAR
      </div>
    );
  }
  // Bonus reel symbols
  if (type === '10x' || type === '5x' || type === '2x') {
    const bg = type === '10x' ? 'from-amber-400 to-orange-600' : type === '5x' ? 'from-cyan-400 to-blue-600' : 'from-lime-400 to-emerald-600';
    return (
      <div className={`w-12 h-12 rounded-full bg-gradient-to-b ${bg} border-2 border-yellow-200 flex items-center justify-center font-black text-white text-base shadow-lg`}>
        {type}
      </div>
    );
  }
  if (type === '$$+' || type === '$+') {
    return (
      <div className="w-12 h-12 rounded-full bg-gradient-to-b from-yellow-300 to-amber-600 border-2 border-white flex items-center justify-center font-black text-red-700 text-sm shadow-lg">
        {type}
      </div>
    );
  }
  if (type === 'RESPIN') {
    return (
      <div className="px-2 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-rose-600 border border-yellow-300 text-white font-black text-[10px] tracking-wider shadow">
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
    if (soundEnabled) sound.playClick();

    const spinDelay = turboMode ? 220 : 520;
    try {
      const [res] = await Promise.all([
        apiFetch('/api/casino/crazy777/spin', {
          method: 'POST',
          body: JSON.stringify({ betAmount })
        }),
        new Promise(r => setTimeout(r, spinDelay))
      ]);

      setReels(res.reels || reels);
      setBonusReel(res.bonusReel || 'NONE');
      setBalance(res.newBalance);
      setLastWin(res.totalWin || 0);
      if (onBalanceChange) onBalanceChange();

      if (res.totalWin > 0) {
        setBannerMsg(`🎉 BIG WIN! +${res.totalWin.toFixed(2)} BDT`);
        if (soundEnabled) sound.playWin();
        if (res.totalWin >= betAmount * 5) {
          try { confetti({ particleCount: 70, spread: 60 }); } catch {}
        }
      }
    } catch (err) {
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
        <span className="text-xs font-black px-3 py-1 rounded-full bg-gradient-to-r from-red-700 to-amber-600 text-yellow-200 border border-yellow-400/50">
          JILI • Crazy 777
        </span>
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>
      </div>

      {/* Crazy 777 Cabinet */}
      <div className="rounded-3xl bg-gradient-to-b from-[#4a0414] via-[#2b030c] to-[#120206] border-2 border-amber-500/60 shadow-2xl overflow-hidden">
        {/* Neon Marquee Header */}
        <div className="bg-gradient-to-r from-red-900 via-orange-600 to-red-900 py-2 px-4 text-center border-b-2 border-yellow-400">
          <h2 className="text-2xl font-black italic tracking-tight text-yellow-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            Crazy 777
          </h2>
        </div>

        {/* Digital Paytable Board */}
        <div className="p-3 bg-[#360512] border-b border-rose-800/60 grid grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="bg-black/50 rounded-xl p-2 border border-rose-700/50 space-y-1">
            <div className="flex justify-between"><span className="text-orange-400 font-black">777🔥 ×3</span><span className="text-yellow-300 font-black">25x</span></div>
            <div className="flex justify-between"><span className="text-red-400 font-black">777 ×3</span><span className="text-yellow-300 font-black">10x</span></div>
            <div className="flex justify-between"><span className="text-emerald-400 font-black">BAR ×3</span><span className="text-yellow-300 font-black">4x</span></div>
          </div>
          <div className="bg-black/50 rounded-xl p-2 border border-rose-700/50 space-y-1">
            <div className="flex justify-between text-amber-300 font-black"><span>Multiple</span><span>10x / 5x / 2x</span></div>
            <div className="flex justify-between text-yellow-400 font-black"><span>Bonus</span><span>$$+ / $+</span></div>
            <div className="flex justify-between text-purple-300 font-black"><span>Special</span><span>RESPIN</span></div>
          </div>
        </div>

        {/* 3 Main Reels + 1 Bonus Reel */}
        <div className="p-3 bg-[#1a0409]">
          <div className="grid grid-cols-4 gap-2 bg-gradient-to-b from-slate-200 via-white to-slate-300 p-2 rounded-2xl border-4 border-amber-500 shadow-inner">
            {reels.map((sym, idx) => (
              <div
                key={idx}
                className={`h-24 rounded-xl bg-gradient-to-b from-slate-100 via-white to-slate-200 border border-slate-300 flex items-center justify-center shadow-inner transition-all ${
                  isSpinning ? 'blur-[2px] opacity-60 scale-95' : 'opacity-100 scale-100'
                }`}
              >
                <ReelSymbol type={sym} />
              </div>
            ))}
            {/* 4th Special Multiplier Reel */}
            <div
              className={`h-24 rounded-xl bg-gradient-to-b from-amber-100 via-yellow-50 to-amber-200 border-2 border-amber-500 flex items-center justify-center shadow-inner transition-all ${
                isSpinning ? 'blur-[2px] opacity-60 scale-95' : 'opacity-100 scale-100'
              }`}
            >
              <ReelSymbol type={bonusReel} />
            </div>
          </div>

          <div className="h-7 flex items-center justify-center mt-2">
            {errorMsg ? (
              <span className="text-xs font-bold text-rose-400">{errorMsg}</span>
            ) : bannerMsg ? (
              <span className="text-sm font-black text-yellow-300 animate-bounce">{bannerMsg}</span>
            ) : (
              <span className="text-xs font-bold text-amber-300">WIN: {lastWin.toFixed(2)} BDT</span>
            )}
          </div>
        </div>

        {/* Bottom Green JILI Control Deck */}
        <div className="bg-[#111318] px-3 py-3 border-t border-slate-800 space-y-2.5">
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
            <span className="text-amber-300 font-bold">Balance: <strong className="text-white font-mono">{balance.toFixed(2)} BDT</strong></span>
            <span className="text-slate-400">{turboMode ? 'Turbo ON' : 'Press turbo spin'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
