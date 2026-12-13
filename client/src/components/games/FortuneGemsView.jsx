import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX, Zap, RotateCw } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const BET_OPTIONS = [5, 10, 20, 50, 100, 200, 500, 1000];

const INITIAL_GRID = [
  ['A', 'K', 'RUBY'],
  ['RUBY', 'EMERALD', 'K'],
  ['SAPPHIRE', 'SAPPHIRE', 'SAPPHIRE']
];

function GemTile({ sym, isMult = false }) {
  if (isMult) {
    return (
      <div className="h-16 sm:h-20 rounded-xl bg-gradient-to-b from-amber-200 via-yellow-400 to-orange-600 border-2 border-yellow-100 flex items-center justify-center font-black text-slate-950 text-sm sm:text-base shadow-lg">
        {sym}
      </div>
    );
  }
  const gemMap = {
    RUBY: { bg: 'from-rose-600 to-red-900 border-amber-400', icon: '♦', text: 'text-rose-200' },
    SAPPHIRE: { bg: 'from-blue-500 to-indigo-900 border-amber-400', icon: '💎', text: 'text-cyan-200' },
    EMERALD: { bg: 'from-emerald-500 to-green-900 border-amber-400', icon: '⬡', text: 'text-emerald-200' },
    A: { bg: 'from-[#4a3b2a] to-[#2b2116] border-amber-600/60', icon: 'A', text: 'text-amber-200' },
    K: { bg: 'from-[#4a3b2a] to-[#2b2116] border-amber-600/60', icon: 'K', text: 'text-amber-300' },
    Q: { bg: 'from-[#4a3b2a] to-[#2b2116] border-amber-600/60', icon: 'Q', text: 'text-rose-300' },
    J: { bg: 'from-[#4a3b2a] to-[#2b2116] border-amber-600/60', icon: 'J', text: 'text-cyan-300' }
  }[sym] || { bg: 'from-slate-700 to-slate-900 border-slate-500', icon: sym, text: 'text-white' };

  return (
    <div className={`h-16 sm:h-20 rounded-xl bg-gradient-to-b ${gemMap.bg} border-2 flex items-center justify-center font-black text-2xl sm:text-3xl shadow-inner ${gemMap.text}`}>
      {gemMap.icon}
    </div>
  );
}

export default function FortuneGemsView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [grid, setGrid] = useState(INITIAL_GRID);
  const [multSym, setMultSym] = useState('500x');
  const [betIndex, setBetIndex] = useState(1);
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
        apiFetch('/api/casino/fortune-gems/spin', {
          method: 'POST',
          body: JSON.stringify({ betAmount })
        }),
        new Promise(r => setTimeout(r, spinDelay))
      ]);

      setGrid(res.grid || INITIAL_GRID);
      setMultSym(res.multSym || '2x');
      setBalance(res.newBalance);
      setLastWin(res.totalWin || 0);
      if (onBalanceChange) onBalanceChange();

      if (res.totalWin > 0) {
        setBannerMsg(`✨ FORTUNE WIN! +${res.totalWin.toFixed(2)} BDT`);
        if (soundEnabled) sound.playWin();
        if (res.totalWin >= betAmount * 3) {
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
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => { setAutoSpin(false); onLeave(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <span className="text-xs font-black px-3 py-1 rounded-full bg-gradient-to-r from-amber-700 to-yellow-600 text-white border border-yellow-300/60">
          JILI • Fortune Gems 500
        </span>
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>
      </div>

      {/* Golden Temple Cabinet */}
      <div className="rounded-3xl bg-gradient-to-b from-[#7c4d1f] via-[#4a2b10] to-[#1e1005] border-2 border-amber-400/70 shadow-2xl overflow-hidden">
        {/* Temple Art Header */}
        <div className="relative h-24 bg-gradient-to-b from-amber-400/30 via-orange-900/50 to-[#3d230d] flex flex-col items-center justify-end pb-2 border-b-2 border-amber-400/60">
          <div className="text-[10px] font-bold text-amber-200/80 uppercase tracking-widest">Ancient Temple Multiplier</div>
          <h2 className="text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            FORTUNE GEMS 500
          </h2>
        </div>

        {/* 3x3 Gems + 4th Multiplier Reel */}
        <div className="p-3 bg-[#2c1909]">
          <div className="grid grid-cols-4 gap-2 bg-[#160b03] p-2.5 rounded-2xl border-2 border-amber-500/70 shadow-inner">
            {grid.map((col, cIdx) => (
              <div key={cIdx} className={`flex flex-col gap-2 transition-all ${isSpinning ? 'blur-[2px] opacity-60' : 'opacity-100'}`}>
                {col.map((sym, rIdx) => (
                  <GemTile key={`${cIdx}-${rIdx}`} sym={sym} />
                ))}
              </div>
            ))}
            {/* 4th Multiplier Reel */}
            <div className={`flex flex-col gap-2 transition-all ${isSpinning ? 'blur-[2px] opacity-60' : 'opacity-100'}`}>
              <GemTile sym="ExNudge" isMult={true} />
              <GemTile sym={multSym} isMult={true} />
              <GemTile sym="100x" isMult={true} />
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

        {/* Bottom Sandstone Controls */}
        <div className="bg-[#1b0e04] px-3 py-3 border-t border-amber-500/40 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-black/50 border border-amber-500/40 rounded-full px-2 py-1">
              <button
                onClick={() => setBetIndex(i => Math.max(0, i - 1))}
                disabled={isSpinning || betIndex === 0}
                className="w-6 h-6 rounded-full bg-amber-800/70 text-white font-black text-xs disabled:opacity-40 cursor-pointer"
              >-</button>
              <span className="px-2 text-xs font-black text-white font-mono">Bet {betAmount}</span>
              <button
                onClick={() => setBetIndex(i => Math.min(BET_OPTIONS.length - 1, i + 1))}
                disabled={isSpinning || betIndex === BET_OPTIONS.length - 1}
                className="w-6 h-6 rounded-full bg-amber-800/70 text-white font-black text-xs disabled:opacity-40 cursor-pointer"
              >+</button>
            </div>

            <button
              onClick={handleSpin}
              disabled={isSpinning}
              className={`w-16 h-16 rounded-full font-black border-3 border-yellow-200 shadow-[0_0_20px_rgba(245,158,11,0.7)] flex flex-col items-center justify-center transition transform active:scale-90 cursor-pointer ${
                isSpinning ? 'bg-slate-700 text-slate-400' : 'bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-600 text-amber-950'
              }`}
            >
              <RotateCw className={`w-6 h-6 stroke-[2.8] ${isSpinning ? 'animate-spin' : ''}`} />
              <span className="text-[9px] font-black leading-none mt-0.5">JILI</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setAutoSpin(!autoSpin)}
                className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
                  autoSpin ? 'bg-emerald-500/30 border-emerald-400 text-emerald-300' : 'bg-black/40 border-amber-500/40 text-amber-200'
                }`}
              >
                <RotateCw className={`w-4 h-4 ${autoSpin ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setTurboMode(!turboMode)}
                className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer ${
                  turboMode ? 'bg-amber-500/30 border-amber-400 text-amber-300' : 'bg-black/40 border-amber-500/40 text-amber-200'
                }`}
              >
                <Zap className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
            className="flex items-center justify-between pt-1.5 border-t border-amber-500/20 text-[11px] cursor-pointer"
          >
            <span className="text-amber-300 font-bold">Balance: <strong className="text-white font-mono">{balance.toFixed(2)} BDT</strong></span>
            <span className="text-amber-200/70">{turboMode ? 'Turbo ON' : 'Tap to Spin'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
