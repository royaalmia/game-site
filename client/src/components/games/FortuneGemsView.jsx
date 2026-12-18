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
    const is500 = sym === '500x' || sym === '100x';
    return (
      <div
        className={`h-16 sm:h-20 rounded-xl border-2 flex items-center justify-center font-black text-sm sm:text-base shadow-[0_4px_12px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.75)] ${
          is500
            ? 'bg-gradient-to-b from-yellow-200 via-amber-400 to-red-600 border-yellow-100 text-red-950'
            : 'bg-gradient-to-b from-amber-200 via-yellow-400 to-orange-600 border-yellow-100 text-slate-950'
        }`}
      >
        {sym}
      </div>
    );
  }

  if (sym === 'RUBY') {
    return (
      <div className="h-16 sm:h-20 rounded-xl bg-gradient-to-b from-[#5e0b1a] via-[#36060f] to-[#1a0207] border-2 border-amber-400/80 flex items-center justify-center shadow-[inset_0_4px_10px_rgba(0,0,0,0.7)]">
        <svg viewBox="0 0 60 60" className="w-11 h-11 drop-shadow-[0_3px_8px_rgba(244,63,94,0.85)]">
          <polygon points="30,6 52,24 30,54 8,24" fill="#e11d48" stroke="#fda4af" strokeWidth="2" />
          <polygon points="30,6 42,24 30,54 18,24" fill="#fb7185" opacity="0.65" />
          <polygon points="18,24 42,24 30,12" fill="#ffe4e6" opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (sym === 'SAPPHIRE') {
    return (
      <div className="h-16 sm:h-20 rounded-xl bg-gradient-to-b from-[#0b2a5e] via-[#06183a] to-[#020a1a] border-2 border-amber-400/80 flex items-center justify-center shadow-[inset_0_4px_10px_rgba(0,0,0,0.7)]">
        <svg viewBox="0 0 60 60" className="w-11 h-11 drop-shadow-[0_3px_8px_rgba(56,189,248,0.85)]">
          <polygon points="18,10 42,10 54,24 30,52 6,24" fill="#0284c7" stroke="#7dd3fc" strokeWidth="2" />
          <polygon points="18,10 42,10 40,24 20,24" fill="#bae6fd" opacity="0.75" />
          <polygon points="20,24 40,24 30,52" fill="#38bdf8" opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (sym === 'EMERALD') {
    return (
      <div className="h-16 sm:h-20 rounded-xl bg-gradient-to-b from-[#064e3b] via-[#022c22] to-[#011812] border-2 border-amber-400/80 flex items-center justify-center shadow-[inset_0_4px_10px_rgba(0,0,0,0.7)]">
        <svg viewBox="0 0 60 60" className="w-11 h-11 drop-shadow-[0_3px_8px_rgba(52,211,153,0.85)]">
          <polygon points="20,8 40,8 50,20 50,40 40,52 20,52 10,40 10,20" fill="#059669" stroke="#6ee7b7" strokeWidth="2" />
          <rect x="20" y="18" width="20" height="24" rx="2" fill="#34d399" opacity="0.6" />
          <polygon points="20,18 40,18 35,24 25,24" fill="#d1fae5" opacity="0.8" />
        </svg>
      </div>
    );
  }

  if (sym === 'WILD') {
    return (
      <div className="h-16 sm:h-20 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-800 border-2 border-yellow-100 flex flex-col items-center justify-center shadow-[0_0_14px_rgba(250,204,21,0.85)]">
        <span className="text-lg leading-none">🦅</span>
        <span className="text-[10px] font-black text-red-900 tracking-wider">WILD</span>
      </div>
    );
  }

  const stoneColors = {
    A: 'text-amber-300',
    K: 'text-orange-300',
    Q: 'text-rose-300',
    J: 'text-cyan-300'
  }[sym] || 'text-white';

  return (
    <div className="h-16 sm:h-20 rounded-xl bg-gradient-to-b from-[#5a4228] via-[#3d2b18] to-[#23170b] border-2 border-amber-600/70 flex items-center justify-center font-black text-3xl shadow-[inset_0_2px_4px_rgba(255,215,128,0.25),0_4px_8px_rgba(0,0,0,0.6)]">
      <span className={`${stoneColors} drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]`}>{sym}</span>
    </div>
  );
}

export default function FortuneGemsView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [grid, setGrid] = useState(INITIAL_GRID);
  const [multSym, setMultSym] = useState('500x');
  const [betIndex, setBetIndex] = useState(1);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningCols, setSpinningCols] = useState([false, false, false, false]);
  const [landedCol, setLandedCol] = useState(-1);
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
    setSpinningCols([...activeSpin]);
    if (soundEnabled) sound.playSlotSpin();

    const GEM_SYMS = ['RUBY', 'SAPPHIRE', 'EMERALD', 'A', 'K', 'Q', 'J'];
    const MULT_SYMS = ['1x', '2x', '3x', '5x', '10x', '100x', '500x'];
    const cycleTimer = setInterval(() => {
      setGrid(prev =>
        prev.map((col, idx) =>
          activeSpin[idx]
            ? [0, 1, 2].map(() => GEM_SYMS[Math.floor(Math.random() * GEM_SYMS.length)])
            : col
        )
      );
      if (activeSpin[3]) {
        setMultSym(MULT_SYMS[Math.floor(Math.random() * MULT_SYMS.length)]);
      }
    }, 75);

    const spinDelay = turboMode ? 120 : 280;
    try {
      const [res] = await Promise.all([
        apiFetch('/api/casino/fortune-gems/spin', {
          method: 'POST',
          body: JSON.stringify({ betAmount })
        }),
        new Promise(r => setTimeout(r, spinDelay))
      ]);

      const finalGrid = res.grid || INITIAL_GRID;
      const finalMult = res.multSym || '2x';
      const stepDelay = turboMode ? 70 : 160;

      for (let c = 0; c < 3; c++) {
        activeSpin[c] = false;
        setSpinningCols([...activeSpin]);
        setLandedCol(c);
        setGrid(prev => prev.map((col, idx) => (idx === c ? finalGrid[c] : col)));
        if (soundEnabled) sound.playClick();
        await new Promise(r => setTimeout(r, stepDelay));
      }
      await new Promise(r => setTimeout(r, turboMode ? 60 : 130));
      activeSpin[3] = false;
      setSpinningCols([...activeSpin]);
      setLandedCol(3);
      setMultSym(finalMult);
      if (soundEnabled) sound.playClick();
      clearInterval(cycleTimer);
      setTimeout(() => setLandedCol(-1), 160);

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
      clearInterval(cycleTimer);
      setSpinningCols([false, false, false, false]);
      setLandedCol(-1);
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
        <div className="relative h-24 bg-[radial-gradient(circle_at_top,#b45309_0%,#451a03_65%,#290f02_100%)] flex flex-col items-center justify-center border-b-2 border-amber-400/70">
          <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-200 uppercase tracking-widest">
            <span>🦅</span>
            <span>Garuda Temple • 5 Lines</span>
            <span>🦅</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-400 to-orange-600 drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]">
            FORTUNE GEMS 500
          </h2>
        </div>

        {/* 3x3 Gems + 4th Multiplier Reel */}
        <div className="p-3 bg-[#2c1909]">
          <div className="grid grid-cols-4 gap-2 bg-[#160b03] p-2.5 rounded-2xl border-2 border-amber-500/70 shadow-inner">
            {grid.map((col, cIdx) => (
              <div
                key={cIdx}
                className={`flex flex-col gap-2 transition-all duration-150 ${
                  spinningCols[cIdx] ? 'blur-[1.5px] opacity-80 scale-95' : landedCol === cIdx ? 'translate-y-1.5 scale-105' : 'opacity-100'
                }`}
              >
                {col.map((sym, rIdx) => (
                  <GemTile key={`${cIdx}-${rIdx}`} sym={sym} />
                ))}
              </div>
            ))}
            {/* 4th Multiplier Reel */}
            <div
              className={`flex flex-col gap-2 transition-all duration-150 ${
                spinningCols[3] ? 'blur-[1.5px] opacity-80 scale-95' : landedCol === 3 ? 'translate-y-1.5 scale-105' : 'opacity-100'
              }`}
            >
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
