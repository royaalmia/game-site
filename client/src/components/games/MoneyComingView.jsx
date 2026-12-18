import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX, Zap, RotateCw } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { sound } from '../../utils/sound';

const BET_OPTIONS = [1, 2, 5, 10, 20, 50, 100, 500];
const WHEEL_SLICES = ['50', '200', '2,000', '500', '100', '300', '150', '1,000'];

export default function MoneyComingView({ currentUser, onLeave, onBalanceChange, onOpenWallet }) {
  const [reels, setReels] = useState(['10', '5', '5']);
  const [bonusReel, setBonusReel] = useState('2x');
  const [betIndex, setBetIndex] = useState(2); // default 5
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningReels, setSpinningReels] = useState([false, false, false, false]);
  const [landedReel, setLandedReel] = useState(-1);
  const [wheelSpinning, setWheelSpinning] = useState(false);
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
  const wheelUnlocked = betAmount >= 5;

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

    const NUM_SYMS = ['10', '5', '1', '0', '00'];
    const BONUS_SYMS = ['NONE', '2x', '5x', '10x', 'RESPIN', 'WHEEL'];
    const cycleTimer = setInterval(() => {
      setReels(prev => prev.map((v, idx) => (activeSpin[idx] ? NUM_SYMS[Math.floor(Math.random() * NUM_SYMS.length)] : v)));
      if (activeSpin[3]) {
        setBonusReel(BONUS_SYMS[Math.floor(Math.random() * BONUS_SYMS.length)]);
      }
    }, 75);

    const spinDelay = turboMode ? 120 : 280;
    try {
      const [res] = await Promise.all([
        apiFetch('/api/casino/money-coming/spin', {
          method: 'POST',
          body: JSON.stringify({ betAmount })
        }),
        new Promise(r => setTimeout(r, spinDelay))
      ]);

      const finalReels = res.reels || ['1', '5', '0'];
      const finalBonus = res.bonusReel || 'NONE';
      const stepDelay = turboMode ? 70 : 160;

      for (let i = 0; i < 3; i++) {
        activeSpin[i] = false;
        setSpinningReels([...activeSpin]);
        setLandedReel(i);
        setReels(prev => prev.map((val, idx) => (idx === i ? finalReels[i] : val)));
        if (soundEnabled) sound.playClick();
        await new Promise(r => setTimeout(r, stepDelay));
      }
      await new Promise(r => setTimeout(r, turboMode ? 60 : 130));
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

      if (res.wheelPrize > 0) {
        setWheelSpinning(true);
        setTimeout(() => setWheelSpinning(false), 1200);
        setBannerMsg(`🎡 LUCKY WHEEL! +${res.wheelPrize} BDT`);
      } else if (res.totalWin > 0) {
        setBannerMsg(`💵 MONEY COMING! +${res.totalWin.toFixed(2)} BDT`);
      }

      if (res.totalWin > 0) {
        if (soundEnabled) sound.playWin();
        if (res.totalWin >= betAmount * 4) {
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
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => { setAutoSpin(false); onLeave(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <span className="text-xs font-black px-3 py-1 rounded-full bg-gradient-to-r from-red-700 to-amber-500 text-yellow-100 border border-yellow-300/60">
          JILI • Money Coming
        </span>
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>
      </div>

      {/* Money Coming Golden Wheel Cabinet */}
      <div className="rounded-3xl bg-gradient-to-b from-[#6e120a] via-[#3f0905] to-[#1a0302] border-2 border-amber-400 shadow-2xl overflow-hidden">
        {/* Top Lucky Wheel */}
        <div className="relative pt-5 pb-3 px-4 bg-[radial-gradient(circle_at_top,#166534_0%,#062c16_45%,#4a0b06_100%)] flex flex-col items-center">
          {/* Top Pointer Arrow */}
          <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-red-500 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] -mb-2 z-20" />
          <div className={`relative w-44 h-44 rounded-full border-[5px] border-yellow-300 shadow-[0_0_28px_rgba(250,204,21,0.65)] overflow-hidden transition-transform duration-1000 ${wheelSpinning ? 'rotate-[720deg]' : ''}`}>
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {WHEEL_SLICES.map((lbl, idx) => {
                const startA = (idx * 45 - 90) * (Math.PI / 180);
                const endA = ((idx + 1) * 45 - 90) * (Math.PI / 180);
                const x1 = 50 + 50 * Math.cos(startA);
                const y1 = 50 + 50 * Math.sin(startA);
                const x2 = 50 + 50 * Math.cos(endA);
                const y2 = 50 + 50 * Math.sin(endA);
                const fill = idx === 2 ? '#dc2626' : idx % 2 === 0 ? '#16a34a' : '#facc15';
                const textFill = idx % 2 === 1 ? '#451a03' : '#ffffff';
                const midA = ((idx + 0.5) * 45 - 90) * (Math.PI / 180);
                const tx = 50 + 32 * Math.cos(midA);
                const ty = 50 + 32 * Math.sin(midA);
                return (
                  <g key={idx}>
                    <path d={`M50,50 L${x1},${y1} A50,50 0 0,1 ${x2},${y2} Z`} fill={fill} stroke="#fef08a" strokeWidth="0.8" />
                    <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fill={textFill} fontSize="7" fontWeight="900">
                      {lbl}
                    </text>
                  </g>
                );
              })}
              <circle cx="50" cy="50" r="14" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
              <text x="50" y="52" textAnchor="middle" dominantBaseline="middle" fill="#451a03" fontSize="14" fontWeight="900">$</text>
            </svg>
            {!wheelUnlocked && (
              <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center text-center p-2">
                <span className="text-[11px] font-black text-yellow-300">Bet 5 Up Game</span>
                <span className="text-[10px] text-white font-bold">To unlock Lucky Wheel</span>
              </div>
            )}
          </div>

          <h2 className="mt-2 text-2xl font-black italic text-red-500 stroke-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" style={{ WebkitTextStroke: '0.8px #fef08a' }}>
            Money Coming
          </h2>

          {/* Unlock Tiers Strip */}
          <div className="w-full mt-2 space-y-1 text-[11px] font-bold">
            <div className="bg-[#2c1206] border border-amber-500/50 rounded-full py-1 px-3 flex items-center justify-center gap-2 text-amber-200">
              <span>Bet <strong className="text-yellow-300">5</strong> unlock</span>
              <span className="px-2 py-0.2 rounded bg-red-600 text-white text-[9px] font-black">SCATTER WHEEL</span>
            </div>
            <div className="bg-[#2c1206] border border-amber-500/50 rounded-full py-1 px-3 flex items-center justify-center gap-2 text-amber-200">
              <span>Bet <strong className="text-yellow-300">1</strong> unlock</span>
              <span className="px-1.5 rounded-full bg-emerald-600 text-white text-[9px] font-black">2x</span>
              <span className="px-1.5 rounded-full bg-purple-600 text-white text-[9px] font-black">5x</span>
              <span className="px-1.5 rounded-full bg-blue-600 text-white text-[9px] font-black">RESPIN</span>
            </div>
          </div>
        </div>

        {/* Green Cylinder Reels + 4th Gold Bonus Reel */}
        <div className="p-3 bg-[radial-gradient(circle_at_center,#3b0905_0%,#190302_100%)]">
          <div className="grid grid-cols-4 gap-1.5 p-2 rounded-2xl border-2 border-yellow-400 bg-gradient-to-b from-amber-700 via-yellow-500 to-amber-800 shadow-[0_8px_24px_rgba(0,0,0,0.8)]">
            {reels.map((num, idx) => (
              <div
                key={idx}
                className={`h-24 rounded-xl bg-gradient-to-b from-[#064e3b] via-[#10b981] to-[#022c22] border-2 border-yellow-300 flex items-center justify-center font-black text-3xl text-yellow-200 shadow-[inset_0_10px_14px_rgba(0,0,0,0.45),inset_0_-10px_14px_rgba(0,0,0,0.45)] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] transition-all duration-150 ${
                  spinningReels[idx] ? 'blur-[1.5px] opacity-80 scale-95' : landedReel === idx ? 'translate-y-1.5 scale-105' : 'opacity-100 scale-100'
                }`}
              >
                {num}
              </div>
            ))}
            <div
              className={`h-24 rounded-xl bg-gradient-to-b from-yellow-100 via-amber-400 to-amber-700 border-2 border-yellow-100 flex items-center justify-center font-black text-sm text-slate-950 shadow-[inset_0_8px_12px_rgba(120,53,15,0.3)] transition-all duration-150 ${
                spinningReels[3] ? 'blur-[1.5px] opacity-80 scale-95' : landedReel === 3 ? 'translate-y-1.5 scale-105' : 'opacity-100 scale-100'
              }`}
            >
              {bonusReel === 'NONE' ? '—' : bonusReel}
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
