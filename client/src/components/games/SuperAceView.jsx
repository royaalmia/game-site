import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX, Zap, RotateCw, Sparkles, Crown } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const BET_OPTIONS = [5, 10, 20, 50, 100, 200, 500, 1000];

const INITIAL_DEMO_GRID = [
  [
    { id: '0-0', symbol: 'J', isGold: false },
    { id: '0-1', symbol: 'CLUB', isGold: false },
    { id: '0-2', symbol: 'DIAMOND', isGold: false },
    { id: '0-3', symbol: 'K', isGold: false }
  ],
  [
    { id: '1-0', symbol: 'J', isGold: true },
    { id: '1-1', symbol: 'SPADE', isGold: false },
    { id: '1-2', symbol: 'J', isGold: false },
    { id: '1-3', symbol: 'Q', isGold: false }
  ],
  [
    { id: '2-0', symbol: 'Q', isGold: false },
    { id: '2-1', symbol: 'DIAMOND', isGold: true },
    { id: '2-2', symbol: 'SPADE', isGold: false },
    { id: '2-3', symbol: 'HEART', isGold: false }
  ],
  [
    { id: '3-0', symbol: 'A', isGold: false },
    { id: '3-1', symbol: 'A', isGold: true },
    { id: '3-2', symbol: 'CLUB', isGold: false },
    { id: '3-3', symbol: 'DIAMOND', isGold: false }
  ],
  [
    { id: '4-0', symbol: 'Q', isGold: false },
    { id: '4-1', symbol: 'A', isGold: false },
    { id: '4-2', symbol: 'A', isGold: false },
    { id: '4-3', symbol: 'A', isGold: false }
  ]
];

function PlayingCardTile({ cell, isWinning, isSpinning }) {
  const { symbol, isGold, transformedFromGold } = cell;

  const isWild = symbol === 'WILD';
  const isScatter = symbol === 'SCATTER';

  const bgClass = isWild
    ? 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 border-2 border-yellow-200 shadow-[0_0_15px_rgba(251,191,36,0.85)]'
    : isScatter
    ? 'bg-gradient-to-br from-rose-600 via-red-600 to-amber-500 border-2 border-amber-300 shadow-[0_0_15px_rgba(244,63,94,0.75)]'
    : isGold
    ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-yellow-600 border-2 border-yellow-100 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
    : 'bg-gradient-to-b from-white to-slate-100 border border-slate-300 shadow-md';

  const renderCardArt = () => {
    if (isWild) {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-xl sm:text-2xl drop-shadow">🃏</span>
          <span className="text-[9px] sm:text-[10px] font-black text-slate-950 tracking-wider bg-white/80 px-1.5 rounded mt-0.5">
            WILD
          </span>
        </div>
      );
    }
    if (isScatter) {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-xl sm:text-2xl drop-shadow">👑</span>
          <span className="text-[8px] sm:text-[9px] font-black text-amber-100 tracking-wider mt-0.5">
            SCATTER
          </span>
        </div>
      );
    }
    if (symbol === 'A') {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className={`text-lg sm:text-xl font-black ${isGold ? 'text-slate-950' : 'text-slate-900'}`}>A</span>
          <span className="text-xl sm:text-2xl text-amber-500 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">♠</span>
          <span className="text-[8px] font-black tracking-widest text-amber-700">ACE</span>
        </div>
      );
    }
    if (symbol === 'K') {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-sm sm:text-base font-black text-amber-700 self-start pl-1 leading-none">K</span>
          <span className="text-xl sm:text-2xl">🤴</span>
        </div>
      );
    }
    if (symbol === 'Q') {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-sm sm:text-base font-black text-rose-700 self-start pl-1 leading-none">Q</span>
          <span className="text-xl sm:text-2xl">👸</span>
        </div>
      );
    }
    if (symbol === 'J') {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-sm sm:text-base font-black text-blue-700 self-start pl-1 leading-none">J</span>
          <span className="text-xl sm:text-2xl">💂</span>
        </div>
      );
    }
    if (symbol === 'SPADE') {
      return <span className="text-2xl sm:text-3xl text-slate-900 drop-shadow-sm">♠</span>;
    }
    if (symbol === 'HEART') {
      return <span className="text-2xl sm:text-3xl text-red-600 drop-shadow-sm">♥</span>;
    }
    if (symbol === 'DIAMOND') {
      return <span className="text-2xl sm:text-3xl text-orange-500 drop-shadow-sm">♦</span>;
    }
    return <span className="text-2xl sm:text-3xl text-emerald-700 drop-shadow-sm">♣</span>;
  };

  return (
    <div
      className={`relative aspect-[3/4] w-full rounded-lg sm:rounded-xl flex items-center justify-center select-none transition-all duration-200 overflow-hidden ${bgClass} ${
        isWinning
          ? 'scale-105 ring-3 ring-amber-400 brightness-110 z-20 animate-pulse'
          : transformedFromGold
          ? 'animate-bounce z-20'
          : ''
      } ${isSpinning ? 'opacity-60 scale-95 blur-[1px]' : 'opacity-100'}`}
    >
      {/* Card corner pip */}
      {isGold && !isWild && (
        <span className="absolute top-0.5 right-1 text-[8px] font-black text-amber-900">★</span>
      )}
      {renderCardArt()}
    </div>
  );
}

export default function SuperAceView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [grid, setGrid] = useState(INITIAL_DEMO_GRID);
  const [betIndex, setBetIndex] = useState(1); // default 10 Tk
  const [isSpinning, setIsSpinning] = useState(false);
  const [winningCells, setWinningCells] = useState([]);
  const [activeMultiplier, setActiveMultiplier] = useState(1);
  const [lastWin, setLastWin] = useState(0);
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bannerMsg, setBannerMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const autoSpinRef = useRef(false);
  autoSpinRef.current = autoSpin;

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
  }, [currentUser?.balance]);

  useEffect(() => {
    sound.enabled = soundEnabled;
  }, [soundEnabled]);

  const betAmount = BET_OPTIONS[betIndex];
  const isFreeSpinMode = freeSpinsLeft > 0;
  const multBar = isFreeSpinMode ? [2, 4, 6, 10] : [1, 2, 3, 5];

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const handleSpin = async (forceFreeSpin = false) => {
    if (isSpinning) return;

    const usingFreeSpin = forceFreeSpin || freeSpinsLeft > 0;
    if (!usingFreeSpin && balance < betAmount) {
      setErrorMsg('পর্যাপ্ত ব্যালেন্স নেই! অনুগ্রহ করে রিচার্জ করুন।');
      setAutoSpin(false);
      return;
    }

    setErrorMsg('');
    setBannerMsg('');
    setLastWin(0);
    setWinningCells([]);
    setActiveMultiplier(usingFreeSpin ? 2 : 1);
    setIsSpinning(true);
    sound.playSlotSpin();

    if (usingFreeSpin) {
      setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
    } else {
      setBalance((prev) => +(prev - betAmount).toFixed(2));
    }

    try {
      const res = await apiFetch('/api/casino/super-ace/spin', {
        method: 'POST',
        body: JSON.stringify({
          betAmount,
          isFreeSpin: usingFreeSpin
        })
      });

      await sleep(turboMode ? 220 : 480);
      setGrid(res.initialGrid);
      setIsSpinning(false);

      // Play cascades step by step
      if (res.cascades && res.cascades.length > 0) {
        let runningWin = 0;
        for (const casc of res.cascades) {
          setActiveMultiplier(casc.multiplier);
          setWinningCells(casc.winningPositions);
          runningWin = +(runningWin + casc.stepWin).toFixed(2);
          setLastWin(runningWin);
          setBannerMsg(`কম্বো x${casc.multiplier}! +${casc.stepWin.toFixed(2)} ৳`);

          if (casc.goldToWild && casc.goldToWild.length > 0) {
            sound.playGoldenWild();
          } else {
            sound.playCardCascade();
          }

          await sleep(turboMode ? 320 : 680);
          setWinningCells([]);
          setGrid(casc.gridAfter);
          await sleep(turboMode ? 180 : 320);
        }
      }

      setGrid(res.finalGrid);
      setBalance(res.newBalance);
      if (onBalanceChange) onBalanceChange();

      if (res.totalWin > 0) {
        setLastWin(res.totalWin);
        if (res.totalWin >= betAmount * 3) {
          sound.playWin();
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 } });
          setBannerMsg(`🎉 মেগা উইন! +${res.totalWin.toFixed(2)} ৳`);
        } else {
          sound.playCashout();
          setBannerMsg(`✨ জিতেছেন +${res.totalWin.toFixed(2)} ৳`);
        }
      }

      if (res.freeSpinsWon > 0) {
        sound.playWin();
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } });
        setFreeSpinsLeft((prev) => prev + res.freeSpinsWon);
        setBannerMsg(`👑 ৩+ স্ক্যাটার! ${res.freeSpinsWon}টি ফ্রি স্পিন!`);
      }

      // Auto spin / Auto Free Spin continuation
      if (autoSpinRef.current) {
        setTimeout(() => {
          handleSpin();
        }, turboMode ? 450 : 900);
      }
    } catch (err) {
      setIsSpinning(false);
      setAutoSpin(false);
      setErrorMsg(err.message || 'স্পিন করতে সমস্যা হয়েছে');
      if (onBalanceChange) onBalanceChange();
    }
  };

  const isCellWinning = (col, row) => {
    return winningCells.some((p) => p.col === col && p.row === row);
  };

  return (
    <div className="max-w-lg mx-auto px-2 pb-10">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => {
            setAutoSpin(false);
            onLeave();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> ব্যাক
        </button>

        <div className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/40 px-3 py-1 rounded-full">
          <Crown className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-black text-amber-300 tracking-wide">SuperAce</span>
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>
      </div>

      {/* Main Casino Cabinet Frame */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0b2922] via-[#071f1a] to-[#051411] border-4 border-amber-500/60 shadow-[0_20px_50px_rgba(0,0,0,0.9)] overflow-hidden p-3 sm:p-4">
        {/* Multiplier Bar */}
        <div className="flex flex-col items-center mb-3">
          {isFreeSpinMode && (
            <div className="mb-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-[11px] font-black animate-pulse">
              🔥 ফ্রি স্পিন বাকি: {freeSpinsLeft}
            </div>
          )}
          <div className="w-full bg-[#1a0d08]/90 border-2 border-amber-500/50 rounded-2xl py-1.5 px-4 flex items-center justify-around shadow-inner">
            {multBar.map((m) => {
              const active = activeMultiplier === m;
              return (
                <span
                  key={m}
                  className={`font-black text-base sm:text-lg px-2.5 py-0.5 rounded-xl transition-all ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 scale-115 shadow-[0_0_15px_rgba(251,191,36,0.9)]'
                      : 'text-amber-500/60'
                  }`}
                >
                  x{m}
                </span>
              );
            })}
          </div>
          <span className="text-[10px] text-amber-200/80 mt-1 font-medium">
            ✨ গোল্ডেন কার্ড মিললেই WILD-এ রূপান্তর ও মাল্টিপ্লায়ার বৃদ্ধি!
          </span>
        </div>

        {/* 5x4 Card Grid */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2 p-2 rounded-2xl bg-[#04120f] border-2 border-amber-600/40 shadow-inner">
          {grid.map((column, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-1.5 sm:gap-2">
              {column.map((cell, rowIdx) => (
                <PlayingCardTile
                  key={cell.id || `${colIdx}-${rowIdx}`}
                  cell={cell}
                  isWinning={isCellWinning(colIdx, rowIdx)}
                  isSpinning={isSpinning}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Win / Status Banner */}
        <div className="h-8 flex items-center justify-center mt-2">
          {errorMsg ? (
            <span className="text-xs font-bold text-rose-400">{errorMsg}</span>
          ) : bannerMsg ? (
            <span className="text-sm font-black text-amber-300 animate-bounce">{bannerMsg}</span>
          ) : (
            <span className="text-[11px] text-emerald-300/70">স্পিন বাটনে চাপ দিয়ে খেলা শুরু করুন</span>
          )}
        </div>

        {/* Balance & Win Strip */}
        <div className="grid grid-cols-2 gap-2 mt-1 mb-3">
          <div
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
            className="bg-slate-950/80 border border-amber-500/30 rounded-2xl px-3 py-2 flex flex-col cursor-pointer hover:border-amber-400 transition"
          >
            <span className="text-[10px] text-slate-400">আপনার ব্যালেন্স</span>
            <span className="text-sm font-black font-mono text-emerald-400">{balance.toFixed(2)} ৳</span>
          </div>
          <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl px-3 py-2 flex flex-col text-right">
            <span className="text-[10px] text-slate-400">সর্বশেষ জয়</span>
            <span className="text-sm font-black font-mono text-amber-400">{lastWin.toFixed(2)} ৳</span>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="flex items-center justify-between gap-2">
          {/* Bet Stepper */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-2xl p-1.5">
            <button
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              disabled={isSpinning || betIndex === 0}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm disabled:opacity-40 cursor-pointer"
            >
              -
            </button>
            <div className="px-2 text-center min-w-[54px]">
              <span className="text-[9px] text-slate-400 block leading-none">বাজি</span>
              <span className="text-xs font-black text-amber-400 font-mono">{betAmount} ৳</span>
            </div>
            <button
              onClick={() => setBetIndex((i) => Math.min(BET_OPTIONS.length - 1, i + 1))}
              disabled={isSpinning || betIndex === BET_OPTIONS.length - 1}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm disabled:opacity-40 cursor-pointer"
            >
              +
            </button>
          </div>

          {/* Turbo & Auto Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTurboMode(!turboMode)}
              title="টার্বো স্পিড"
              className={`p-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                turboMode
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              <Zap className="w-4 h-4" />
            </button>

            <button
              onClick={() => setAutoSpin(!autoSpin)}
              title="অটো স্পিন"
              className={`px-2.5 py-2.5 rounded-2xl border text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                autoSpin
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${autoSpin ? 'animate-spin' : ''}`} />
              <span>অটো</span>
            </button>
          </div>

          {/* Giant Golden SPIN Button */}
          <button
            onClick={() => handleSpin()}
            disabled={isSpinning}
            className={`w-16 h-16 rounded-full font-black text-xs shadow-[0_8px_25px_rgba(245,158,11,0.5)] border-2 border-yellow-200 flex flex-col items-center justify-center transition transform active:scale-90 cursor-pointer ${
              isSpinning
                ? 'bg-slate-700 text-slate-400 border-slate-600'
                : 'bg-gradient-to-br from-yellow-300 via-amber-500 to-orange-600 hover:brightness-110 text-slate-950'
            }`}
          >
            <Sparkles className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
            <span className="mt-0.5">{isFreeSpinMode ? 'ফ্রি' : 'স্পিন'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
