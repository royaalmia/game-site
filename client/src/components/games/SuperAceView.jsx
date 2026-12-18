import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX, Zap, RotateCw } from 'lucide-react';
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

// High-Detail Vector Playing Card Artwork matching JILI Super Ace
function CardSvgArt({ symbol, isGold }) {
  if (symbol === 'WILD') {
    return (
      <svg viewBox="0 0 80 106" className="w-full h-full">
        <defs>
          <linearGradient id="wildBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="76" height="102" rx="8" fill="url(#wildBg)" stroke="#fffbeb" strokeWidth="2.5" />
        {/* Jester Hat */}
        <path d="M16,58 C12,38 24,22 32,34 C36,16 44,16 48,34 C56,22 68,38 64,58 Z" fill="#dc2626" stroke="#fef08a" strokeWidth="2" />
        <path d="M28,58 C32,34 40,20 40,20 C40,20 48,34 52,58 Z" fill="#facc15" />
        <circle cx="16" cy="30" r="4.5" fill="#fef08a" />
        <circle cx="40" cy="18" r="5" fill="#fef08a" />
        <circle cx="64" cy="30" r="4.5" fill="#fef08a" />
        {/* Banner */}
        <rect x="8" y="64" width="64" height="22" rx="5" fill="#7f1d1d" stroke="#fde047" strokeWidth="2" />
        <text x="40" y="79" textAnchor="middle" fill="#fef08a" fontSize="14" fontWeight="900" fontFamily="serif">
          WILD
        </text>
      </svg>
    );
  }

  if (symbol === 'SCATTER') {
    return (
      <svg viewBox="0 0 80 106" className="w-full h-full">
        <defs>
          <linearGradient id="scatBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="100%" stopColor="#450a0a" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="76" height="102" rx="8" fill="url(#scatBg)" stroke="#fbbf24" strokeWidth="3" />
        {/* Royal Gold Crown */}
        <path d="M14,62 L18,30 L32,46 L40,24 L48,46 L62,30 L66,62 Z" fill="#fbbf24" stroke="#fef9c3" strokeWidth="1.5" />
        <circle cx="18" cy="28" r="3.5" fill="#fef08a" />
        <circle cx="40" cy="22" r="4.5" fill="#fef08a" />
        <circle cx="62" cy="28" r="3.5" fill="#fef08a" />
        <circle cx="40" cy="48" r="4" fill="#ef4444" stroke="#fef08a" strokeWidth="1" />
        <rect x="6" y="68" width="68" height="20" rx="5" fill="#b45309" stroke="#fde047" strokeWidth="1.5" />
        <text x="40" y="82" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900" letterSpacing="0.5">
          SCATTER
        </text>
      </svg>
    );
  }

  const cardFill = isGold ? 'url(#goldCardGrad)' : 'url(#whiteCardGrad)';
  const cardStroke = isGold ? '#fde047' : '#cbd5e1';

  return (
    <svg viewBox="0 0 80 106" className="w-full h-full">
      <defs>
        <linearGradient id="whiteCardGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#eef2f6" />
        </linearGradient>
        <linearGradient id="goldCardGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="35%" stopColor="#facc15" />
          <stop offset="70%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
      </defs>

      <rect x="1.5" y="1.5" width="77" height="103" rx="7" fill={cardFill} stroke={cardStroke} strokeWidth="2" />
      <rect x="5" y="5" width="70" height="96" rx="4" fill="none" stroke={isGold ? '#92400e' : '#e2e8f0'} strokeWidth="1" opacity="0.6" />

      {symbol === 'A' && (
        <>
          <text x="10" y="20" fill={isGold ? '#451a03' : '#0f172a'} fontSize="14" fontWeight="900" fontFamily="serif">A</text>
          <text x="10" y="31" fill={isGold ? '#451a03' : '#0f172a'} fontSize="10" fontWeight="900">♠</text>
          {/* Large Gold/Black Ace of Spades */}
          <path
            d="M40,26 C26,42 18,52 18,62 C18,71 25,76 32,76 C35,76 38,74 39,72 L35,84 L45,84 L41,72 C42,74 45,76 48,76 C55,76 62,71 62,62 C62,52 54,42 40,26 Z"
            fill="#0f172a"
            stroke="#fbbf24"
            strokeWidth="2.5"
          />
          <text x="40" y="62" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="900" fontFamily="serif">ACE</text>
          <text x="70" y="96" textAnchor="end" fill={isGold ? '#451a03' : '#0f172a'} fontSize="14" fontWeight="900" fontFamily="serif">A</text>
        </>
      )}

      {symbol === 'K' && (
        <>
          <text x="10" y="20" fill="#991b1b" fontSize="14" fontWeight="900" fontFamily="serif">K</text>
          <text x="10" y="31" fill="#991b1b" fontSize="10" fontWeight="900">♥</text>
          {/* Royal King Portrait */}
          <rect x="20" y="24" width="40" height="58" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <path d="M24,40 L28,28 L35,34 L40,26 L45,34 L52,28 L56,40 Z" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
          <circle cx="40" cy="49" r="9" fill="#fed7aa" stroke="#9a3412" strokeWidth="1" />
          <path d="M32,53 Q40,62 48,53" fill="#78350f" />
          <path d="M24,82 L28,60 L52,60 L56,82 Z" fill="#b91c1c" />
          <rect x="37" y="60" width="6" height="22" fill="#facc15" />
          <text x="70" y="96" textAnchor="end" fill="#991b1b" fontSize="14" fontWeight="900" fontFamily="serif">K</text>
        </>
      )}

      {symbol === 'Q' && (
        <>
          <text x="10" y="20" fill="#be123c" fontSize="14" fontWeight="900" fontFamily="serif">Q</text>
          <text x="10" y="31" fill="#be123c" fontSize="10" fontWeight="900">♦</text>
          {/* Royal Queen Portrait */}
          <rect x="20" y="24" width="40" height="58" rx="4" fill="#ffe4e6" stroke="#be123c" strokeWidth="1.5" />
          <path d="M26,38 L30,27 L40,33 L50,27 L54,38 Z" fill="#fbbf24" stroke="#881337" strokeWidth="1" />
          <circle cx="40" cy="48" r="8.5" fill="#fed7aa" stroke="#9f1239" strokeWidth="1" />
          <path d="M25,82 L30,58 L50,58 L55,82 Z" fill="#e11d48" />
          <circle cx="40" cy="64" r="3" fill="#fef08a" />
          <text x="70" y="96" textAnchor="end" fill="#be123c" fontSize="14" fontWeight="900" fontFamily="serif">Q</text>
        </>
      )}

      {symbol === 'J' && (
        <>
          <text x="10" y="20" fill="#1d4ed8" fontSize="14" fontWeight="900" fontFamily="serif">J</text>
          <text x="10" y="31" fill="#1d4ed8" fontSize="10" fontWeight="900">♣</text>
          {/* Royal Jack Portrait */}
          <rect x="20" y="24" width="40" height="58" rx="4" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="1.5" />
          <path d="M25,38 Q40,24 55,38 Z" fill="#1e40af" />
          <circle cx="40" cy="48" r="8.5" fill="#fed7aa" stroke="#1e3a8a" strokeWidth="1" />
          <path d="M25,82 L29,58 L51,58 L55,82 Z" fill="#2563eb" />
          <path d="M36,58 L40,72 L44,58" fill="#fbbf24" />
          <text x="70" y="96" textAnchor="end" fill="#1d4ed8" fontSize="14" fontWeight="900" fontFamily="serif">J</text>
        </>
      )}

      {symbol === 'SPADE' && (
        <>
          <text x="10" y="20" fill="#0f172a" fontSize="13" fontWeight="900">♠</text>
          <path
            d="M40,28 C27,43 20,52 20,61 C20,69 26,74 33,74 C36,74 38,72 39,70 L36,82 L44,82 L41,70 C42,72 44,74 47,74 C54,74 60,69 60,61 C60,52 53,43 40,28 Z"
            fill="#0f172a"
          />
          <text x="70" y="96" textAnchor="end" fill="#0f172a" fontSize="13" fontWeight="900">♠</text>
        </>
      )}

      {symbol === 'HEART' && (
        <>
          <text x="10" y="20" fill="#dc2626" fontSize="13" fontWeight="900">♥</text>
          <path
            d="M40,78 C40,78 18,62 18,45 C18,36 25,30 33,30 C37,30 40,33 40,36 C40,33 43,30 47,30 C55,30 62,36 62,45 C62,62 40,78 40,78 Z"
            fill="#dc2626"
          />
          <text x="70" y="96" textAnchor="end" fill="#dc2626" fontSize="13" fontWeight="900">♥</text>
        </>
      )}

      {symbol === 'DIAMOND' && (
        <>
          <text x="10" y="20" fill="#ea580c" fontSize="13" fontWeight="900">♦</text>
          <polygon points="40,26 60,53 40,80 20,53" fill="#ea580c" />
          <polygon points="40,33 52,53 40,73 28,53" fill="#fb923c" opacity="0.4" />
          <text x="70" y="96" textAnchor="end" fill="#ea580c" fontSize="13" fontWeight="900">♦</text>
        </>
      )}

      {symbol === 'CLUB' && (
        <>
          <text x="10" y="20" fill="#059669" fontSize="13" fontWeight="900">♣</text>
          <circle cx="40" cy="39" r="11" fill="#047857" />
          <circle cx="28" cy="56" r="11" fill="#047857" />
          <circle cx="52" cy="56" r="11" fill="#047857" />
          <path d="M37,56 L34,80 L46,80 L43,56 Z" fill="#047857" />
          <text x="70" y="96" textAnchor="end" fill="#059669" fontSize="13" fontWeight="900">♣</text>
        </>
      )}
    </svg>
  );
}

function PlayingCardTile({ cell, isWinning, isSpinning }) {
  const { symbol, isGold, transformedFromGold } = cell;

  return (
    <div
      className={`relative aspect-[3/4] w-full rounded-lg sm:rounded-xl select-none transition-all duration-200 overflow-hidden border ${
        isGold ? 'border-yellow-300/90' : 'border-slate-300/60'
      } ${
        isWinning
          ? 'scale-105 ring-2 ring-yellow-300 brightness-115 z-20 shadow-[0_0_22px_rgba(250,204,21,0.95)]'
          : transformedFromGold
          ? 'animate-bounce z-20 shadow-[0_0_18px_rgba(250,204,21,0.9)]'
          : 'shadow-[0_5px_12px_rgba(0,0,0,0.55)]'
      } ${isSpinning ? 'opacity-65 scale-95 blur-[1px] translate-y-1' : 'opacity-100 translate-y-0'}`}
    >
      <CardSvgArt symbol={symbol} isGold={isGold} />
      {isGold && symbol !== 'WILD' && (
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/30 to-transparent pointer-events-none animate-pulse" />
      )}
    </div>
  );
}

export default function SuperAceView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [grid, setGrid] = useState(INITIAL_DEMO_GRID);
  const [betIndex, setBetIndex] = useState(1); // default 10 Tk
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningCols, setSpinningCols] = useState([false, false, false, false, false]);
  const [landedCol, setLandedCol] = useState(-1);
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
      setErrorMsg('Insufficient balance! Please deposit funds.');
      setAutoSpin(false);
      return;
    }

    setErrorMsg('');
    setBannerMsg('');
    setLastWin(0);
    setWinningCells([]);
    setActiveMultiplier(usingFreeSpin ? 2 : 1);
    setIsSpinning(true);
    const activeSpinCols = [true, true, true, true, true];
    setSpinningCols([...activeSpinCols]);
    sound.playSlotSpin();

    const SPIN_SYMS = ['A', 'K', 'Q', 'J', 'SPADE', 'HEART', 'DIAMOND', 'CLUB'];
    const cycleTimer = setInterval(() => {
      setGrid(prev =>
        prev.map((col, cIdx) =>
          activeSpinCols[cIdx]
            ? col.map((_, rIdx) => ({
                id: `spin-${cIdx}-${rIdx}-${Math.random()}`,
                symbol: SPIN_SYMS[Math.floor(Math.random() * SPIN_SYMS.length)],
                isGold: Math.random() < 0.18
              }))
            : col
        )
      );
    }, 75);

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

      await sleep(turboMode ? 120 : 260);
      const stepDelay = turboMode ? 55 : 135;
      for (let c = 0; c < 5; c++) {
        activeSpinCols[c] = false;
        setSpinningCols([...activeSpinCols]);
        setLandedCol(c);
        setGrid(prev => prev.map((col, idx) => (idx === c ? res.initialGrid[c] : col)));
        sound.playClick();
        await sleep(stepDelay);
      }
      clearInterval(cycleTimer);
      setLandedCol(-1);
      setIsSpinning(false);

      if (res.cascades && res.cascades.length > 0) {
        let runningWin = 0;
        for (const casc of res.cascades) {
          setActiveMultiplier(casc.multiplier);
          setWinningCells(casc.winningPositions);
          runningWin = +(runningWin + casc.stepWin).toFixed(2);
          setLastWin(runningWin);
          setBannerMsg(`Combo x${casc.multiplier}! +${casc.stepWin.toFixed(2)} BDT`);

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
          setBannerMsg(`🎉 MEGA WIN! +${res.totalWin.toFixed(2)} BDT`);
        } else {
          sound.playCashout();
          setBannerMsg(`✨ WON +${res.totalWin.toFixed(2)} BDT`);
        }
      }

      if (res.freeSpinsWon > 0) {
        sound.playWin();
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } });
        setFreeSpinsLeft((prev) => prev + res.freeSpinsWon);
        setBannerMsg(`👑 3+ SCATTERS! ${res.freeSpinsWon} FREE SPINS!`);
      }

      if (autoSpinRef.current) {
        setTimeout(() => {
          handleSpin();
        }, turboMode ? 450 : 900);
      }
    } catch (err) {
      clearInterval(cycleTimer);
      setSpinningCols([false, false, false, false, false]);
      setLandedCol(-1);
      setIsSpinning(false);
      setAutoSpin(false);
      setErrorMsg(err.message || 'Failed to spin. Please try again.');
      if (onBalanceChange) onBalanceChange();
    }
  };

  const isCellWinning = (col, row) => {
    return winningCells.some((p) => p.col === col && p.row === row);
  };

  return (
    <div className="max-w-lg mx-auto px-2 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => {
            setAutoSpin(false);
            onLeave();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        {/* JILI SuperAce Crown Emblem */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#3a1f04] via-[#5e3407] to-[#3a1f04] border border-amber-400/60 shadow-lg">
          <svg viewBox="0 0 36 28" className="w-5 h-4">
            <path d="M4,24 L6,10 L14,16 L18,4 L22,16 L30,10 L32,24 Z" fill="#facc15" stroke="#dc2626" strokeWidth="1.5" />
            <circle cx="6" cy="9" r="2.2" fill="#fef08a" />
            <circle cx="18" cy="3" r="2.5" fill="#fef08a" />
            <circle cx="30" cy="9" r="2.2" fill="#fef08a" />
          </svg>
          <span className="text-xs font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 to-amber-500">
            SuperAce
          </span>
        </div>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>
      </div>

      {/* Ornate JILI SuperAce Cabinet */}
      <div className="relative rounded-3xl bg-[#0b1024] border-2 border-[#b7791f] shadow-[0_24px_60px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Royal Navy Damask Top Backdrop */}
        <div className="relative bg-[radial-gradient(circle_at_top,#1e2952_0%,#0b1024_80%)] px-3 pt-2.5 pb-1 flex items-center justify-between border-b border-amber-500/25">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 font-black text-[10px] tracking-widest shadow">
              JILI
            </span>
            <span className="text-[10px] text-amber-200/80 font-bold">1024 WAYS</span>
          </div>
          <div className="px-2.5 py-0.5 rounded-full bg-gradient-to-b from-rose-500 via-red-600 to-rose-900 border border-yellow-300/80 text-[10px] font-black text-yellow-200 shadow-[0_0_12px_rgba(239,68,68,0.6)]">
            BUY BONUS
          </div>
        </div>

        {/* Mahogany Top Header */}
        <div className="relative bg-gradient-to-b from-[#6a2e11] via-[#4a1d08] to-[#2e1004] border-b-2 border-[#e0a442] pt-2.5 pb-2 px-3 text-center shadow-inner">
          {/* Vertical JILI Side Tab */}
          <div className="absolute left-0 top-2.5 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 text-slate-950 font-black text-[10px] tracking-widest px-1.5 py-2 rounded-r-lg shadow-lg border border-yellow-200/70 [writing-mode:vertical-rl]">
            JILI
          </div>

          <h2 className="text-2xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-100 to-amber-400 drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]">
            SuperAce
          </h2>

          {isFreeSpinMode && (
            <div className="mt-1 inline-block px-3 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white text-[11px] font-black animate-pulse shadow">
              🔥 Free Spins Left: {freeSpinsLeft}
            </div>
          )}

          {/* Golden Pill Multiplier Bar */}
          <div className="mt-2 mx-auto max-w-[260px] bg-gradient-to-b from-[#fde047] via-[#eab308] to-[#a16207] border-2 border-[#fef08a] rounded-full py-1 px-3 flex items-center justify-around shadow-[0_4px_15px_rgba(0,0,0,0.65)]">
            {multBar.map((m) => {
              const active = activeMultiplier === m;
              return (
                <span
                  key={m}
                  className={`font-black text-base sm:text-lg px-2.5 py-0.5 rounded-full transition-all ${
                    active
                      ? 'bg-gradient-to-b from-orange-500 to-red-600 text-white scale-115 shadow-[0_0_12px_rgba(249,115,22,0.95)]'
                      : 'text-amber-950/80'
                  }`}
                >
                  ×{m}
                </span>
              );
            })}
          </div>

          {/* Info Marquee Strip */}
          <div className="mt-2 bg-black/45 border border-amber-500/20 rounded-lg py-1 px-2 text-[11px] text-amber-100/90 font-semibold truncate">
            {errorMsg ? (
              <span className="text-rose-400 font-bold">{errorMsg}</span>
            ) : bannerMsg ? (
              <span className="text-yellow-300 font-black animate-pulse">{bannerMsg}</span>
            ) : (
              'Get a Golden Card and have a chance to win Combo Multipliers!'
            )}
          </div>
        </div>

        {/* Teal-Emerald Felt 5x4 Reel Grid */}
        <div className="relative bg-[radial-gradient(circle_at_center,#106b73_0%,#094348_55%,#042226_100%)] p-2 sm:p-2.5 border-y-2 border-[#d49b35]/60 shadow-[inset_0_8px_24px_rgba(0,0,0,0.7)]">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {grid.map((column, colIdx) => (
              <div
                key={colIdx}
                className={`flex flex-col gap-1.5 sm:gap-2 bg-black/15 p-0.5 rounded-xl border border-emerald-400/10 transition-transform duration-150 ${
                  landedCol === colIdx ? 'translate-y-1 scale-[1.02]' : ''
                }`}
              >
                {column.map((cell, rowIdx) => (
                  <PlayingCardTile
                    key={cell.id || `${colIdx}-${rowIdx}`}
                    cell={cell}
                    isWinning={isCellWinning(colIdx, rowIdx)}
                    isSpinning={spinningCols[colIdx]}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* WIN Readout Strip */}
          <div className="mt-2.5 flex items-center justify-center gap-3 text-sm font-black bg-black/35 rounded-full py-1 px-4 w-fit mx-auto border border-amber-400/30">
            <span className="text-amber-400 tracking-wider">WIN</span>
            <span className="font-mono text-white text-base">{lastWin.toFixed(3)}</span>
          </div>
        </div>

        {/* Curved Mahogany & Gold Bottom Control Deck */}
        <div className="bg-gradient-to-b from-[#4a1d08] via-[#2b1004] to-[#140702] px-3 pt-3 pb-2.5 border-t-2 border-[#c98b2e] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* Left: Sound + Bet */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="w-9 h-9 rounded-full bg-[#3a1f10] border border-amber-500/40 flex items-center justify-center text-amber-200 cursor-pointer"
                title="Sound"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              </button>

              <div className="flex items-center gap-1 bg-[#1e0d05] border border-amber-500/40 rounded-full px-2 py-1">
                <button
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  disabled={isSpinning || betIndex === 0}
                  className="w-6 h-6 rounded-full bg-amber-800/60 hover:bg-amber-700 text-amber-100 font-black text-xs disabled:opacity-40 cursor-pointer"
                >
                  -
                </button>
                <div className="px-1 text-center">
                  <span className="text-[10px] text-amber-200/80 font-bold">Bet </span>
                  <span className="text-xs font-black text-white font-mono">{betAmount}</span>
                </div>
                <button
                  onClick={() => setBetIndex((i) => Math.min(BET_OPTIONS.length - 1, i + 1))}
                  disabled={isSpinning || betIndex === BET_OPTIONS.length - 1}
                  className="w-6 h-6 rounded-full bg-amber-800/60 hover:bg-amber-700 text-amber-100 font-black text-xs disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Center: Large 24K Gold Circular JILI SPIN Button */}
            <button
              onClick={() => handleSpin()}
              disabled={isSpinning}
              className={`w-16 h-16 -mt-6 rounded-full font-black shadow-[0_6px_22px_rgba(245,158,11,0.75),inset_0_2px_6px_rgba(255,255,255,0.9)] border-3 border-yellow-200 flex flex-col items-center justify-center transition transform active:scale-90 cursor-pointer ${
                isSpinning
                  ? 'bg-slate-700 text-slate-300 border-slate-500'
                  : 'bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 hover:brightness-110 text-amber-950'
              }`}
            >
              <RotateCw className={`w-6 h-6 stroke-[2.8] ${isSpinning ? 'animate-spin' : ''}`} />
              <span className="text-[9px] font-black leading-none mt-0.5">
                {isFreeSpinMode ? 'FREE' : 'JILI'}
              </span>
            </button>

            {/* Right: Auto & Turbo */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAutoSpin(!autoSpin)}
                title="Auto Spin"
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                  autoSpin
                    ? 'bg-emerald-500/30 border-emerald-400 text-emerald-300'
                    : 'bg-[#3a1f10] border-amber-500/40 text-amber-200'
                }`}
              >
                <RotateCw className={`w-4 h-4 ${autoSpin ? 'animate-spin' : ''}`} />
              </button>

              <button
                onClick={() => setTurboMode(!turboMode)}
                title="Turbo Spin"
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer ${
                  turboMode
                    ? 'bg-amber-500/35 border-amber-400 text-amber-300'
                    : 'bg-[#3a1f10] border-amber-500/40 text-amber-200'
                }`}
              >
                <Zap className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Status Bar (LV0 Balance + Wi-Fi) */}
          <div className="flex items-center justify-between pt-1.5 border-t border-amber-500/20 text-[11px]">
            <div
              onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
              className="flex items-center gap-2 cursor-pointer"
            >
              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200 font-black text-[9px]">
                LV1
              </span>
              <span className="text-amber-300 font-bold">Balance</span>
              <span className="font-mono font-black text-white">{balance.toFixed(2)}</span>
            </div>
            <span className="text-[10px] text-amber-200/70">
              {turboMode ? 'Turbo ON' : 'Press turbo spin'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
