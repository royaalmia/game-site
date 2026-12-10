import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../../utils/sound';

const QUICK_AMOUNTS = [10, 20, 50, 100];

// Smooth 60fps HTML5 Canvas Flight Stage matching Spribe Aviator
function AviatorFlightCanvas({ phase, multiplier, crashPoint, waitTimeLeft, betsCount }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ phase, multiplier, crashPoint });

  useEffect(() => {
    stateRef.current = { phase, multiplier, crashPoint };
  }, [phase, multiplier, crashPoint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let angleOffset = 0;
    let crashFlyOffset = 0;

    const render = (time) => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Dark base background
      ctx.fillStyle = '#0a0a0d';
      ctx.fillRect(0, 0, w, h);

      // 2. Rotating sunburst rays from bottom-left origin
      const { phase: ph, multiplier: mult } = stateRef.current;
      angleOffset += ph === 'flying' ? 0.0025 : 0.0008;

      ctx.save();
      ctx.translate(0, h);
      const numRays = 24;
      const maxR = Math.hypot(w, h) * 1.2;
      for (let i = 0; i < numRays; i++) {
        if (i % 2 === 0) {
          const a1 = (i / numRays) * Math.PI * 2 + angleOffset;
          const a2 = ((i + 1) / numRays) * Math.PI * 2 + angleOffset;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, maxR, a1, a2);
          ctx.closePath();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Purple/magenta center radial glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, w * 0.55);
      glow.addColorStop(0, ph === 'crashed' ? 'rgba(225, 29, 72, 0.24)' : 'rgba(139, 92, 246, 0.22)');
      glow.addColorStop(1, 'rgba(10, 10, 13, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // 4. Axis lines (subtle)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(22, 10);
      ctx.lineTo(22, h - 18);
      ctx.lineTo(w - 10, h - 18);
      ctx.stroke();

      // Axis moving dots
      const dotShift = ph === 'flying' ? (time * 0.04) % 36 : 0;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let x = 36 - dotShift; x < w - 16; x += 36) {
        if (x > 24) {
          ctx.beginPath();
          ctx.arc(x, h - 18, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let y = h - 34 + (dotShift % 28); y > 14; y -= 28) {
        if (y < h - 20) {
          ctx.beginPath();
          ctx.arc(22, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Flight curve & Red Spribe Plane
      if (ph === 'flying' || ph === 'crashed') {
        if (ph === 'flying') {
          crashFlyOffset = 0;
        } else {
          crashFlyOffset = Math.min(w * 0.8, crashFlyOffset + 14);
        }

        const startX = 22;
        const startY = h - 18;
        const rawProgress = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(5.5));
        const bobY = ph === 'flying' ? Math.sin(time * 0.005) * 4 : 0;

        const tipX = startX + rawProgress * (w * 0.72);
        const tipY = startY - Math.pow(rawProgress, 0.82) * (h * 0.64) + bobY;

        if (ph === 'flying') {
          const cpX = startX + (tipX - startX) * 0.55;
          const cpY = startY - 4;

          // Gradient area fill under curve
          const areaGrad = ctx.createLinearGradient(0, tipY, 0, startY);
          areaGrad.addColorStop(0, 'rgba(225, 29, 72, 0.5)');
          areaGrad.addColorStop(1, 'rgba(225, 29, 72, 0.04)');

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
          ctx.lineTo(tipX, startY);
          ctx.closePath();
          ctx.fillStyle = areaGrad;
          ctx.fill();

          // Glowing red flight stroke
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
          ctx.strokeStyle = '#e11d48';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#e11d48';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Draw Detailed Red Propeller Plane (zooms off right when crashed)
        const px = tipX + crashFlyOffset;
        const py = tipY - crashFlyOffset * 0.45;
        if (px < w + 80 && py > -60) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(-0.16);

          // Plane outer glow
          ctx.shadowColor = 'rgba(225, 29, 72, 0.85)';
          ctx.shadowBlur = 14;

          // Fuselage
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.moveTo(-26, 4);
          ctx.lineTo(-4, -5);
          ctx.lineTo(18, -5);
          ctx.lineTo(28, 1);
          ctx.lineTo(20, 8);
          ctx.lineTo(-14, 9);
          ctx.closePath();
          ctx.fill();

          // Top wing
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(-4, -5);
          ctx.lineTo(6, -16);
          ctx.lineTo(14, -16);
          ctx.lineTo(8, -5);
          ctx.closePath();
          ctx.fill();

          // Tail fin with X emblem
          ctx.fillStyle = '#be123c';
          ctx.beginPath();
          ctx.moveTo(-26, 4);
          ctx.lineTo(-30, -8);
          ctx.lineTo(-22, -8);
          ctx.lineTo(-17, 2);
          ctx.closePath();
          ctx.fill();

          // Cockpit window
          ctx.fillStyle = '#ffe4e6';
          ctx.beginPath();
          ctx.arc(12, -1, 3, 0, Math.PI * 2);
          ctx.fill();

          // Spinning Propeller Blur
          ctx.shadowBlur = 0;
          const propH = 7 + Math.abs(Math.sin(time * 0.04)) * 9;
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(28, 1 - propH);
          ctx.lineTo(28, 1 + propH);
          ctx.stroke();

          ctx.restore();
        }
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="relative h-56 sm:h-64 rounded-2xl bg-[#0a0a0d] border border-[#2c2d35] overflow-hidden shadow-2xl mb-3">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Center Multiplier / Status Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
        {phase === 'waiting' && (
          <div className="text-center space-y-2 px-6">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400 block">
              পরবর্তী রাউন্ড শুরু হচ্ছে
            </span>
            <span className="text-3xl font-black font-mono text-white block">{waitTimeLeft}s</span>
            <div className="w-44 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-auto">
              <div
                className="h-full bg-[#e11d48] transition-all duration-700"
                style={{ width: `${(waitTimeLeft / 5) * 100}%` }}
              />
            </div>
          </div>
        )}

        {phase === 'flying' && (
          <span className="text-5xl sm:text-6xl font-black font-mono text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
            {multiplier.toFixed(2)}x
          </span>
        )}

        {phase === 'crashed' && (
          <div className="text-center">
            <span className="text-sm font-black uppercase tracking-wider text-rose-400 block mb-1">
              বিমান উড়ে গেছে!
            </span>
            <span className="text-5xl sm:text-6xl font-black font-mono text-[#e11d48] drop-shadow-[0_0_24px_rgba(225,29,72,0.8)]">
              {Number(crashPoint || multiplier).toFixed(2)}x
            </span>
          </div>
        )}
      </div>

      {/* Bottom-Right Live Avatar Cluster Pill (matching screenshot) */}
      <div className="absolute bottom-2.5 right-3 bg-black/75 border border-slate-700/80 rounded-full pl-1.5 pr-2.5 py-0.5 flex items-center gap-1.5 text-[11px] font-mono text-white z-10">
        <div className="flex -space-x-1.5">
          <span className="w-4 h-4 rounded-full bg-amber-500 border border-black inline-block" />
          <span className="w-4 h-4 rounded-full bg-emerald-500 border border-black inline-block" />
          <span className="w-4 h-4 rounded-full bg-sky-500 border border-black inline-block" />
        </div>
        <span>{180 + betsCount}</span>
      </div>
    </div>
  );
}

function BetPanel({
  slot,
  phase,
  multiplier,
  myBet,
  onPlaceBet,
  onCancelBet,
  onCashout
}) {
  const [modeTab, setModeTab] = useState('bet'); // 'bet' | 'auto'
  const [amount, setAmount] = useState(20);
  const [autoCashoutEnabled, setAutoCashoutEnabled] = useState(false);
  const [autoCashoutMult, setAutoCashoutMult] = useState('2.00');

  const adjustAmount = (delta) => {
    setAmount((prev) => Math.min(10000, Math.max(10, +(prev + delta).toFixed(0))));
  };

  const handleMainAction = () => {
    sound.playClick();
    if (phase === 'waiting') {
      if (myBet) {
        onCancelBet(slot);
      } else {
        onPlaceBet(slot, amount, autoCashoutEnabled ? parseFloat(autoCashoutMult) : null);
      }
    } else if (phase === 'flying') {
      if (myBet && !myBet.cashedOut) {
        onCashout(slot);
      }
    }
  };

  let btnClass = 'bg-gradient-to-b from-[#2ecc71] to-[#218838] hover:brightness-110 text-white shadow-[0_0_18px_rgba(40,167,69,0.45)] border border-emerald-400/50';
  let btnTopText = 'বাজি ধরুন';
  let btnSubText = `${amount.toFixed(2)} ৳`;
  let disabled = false;

  if (phase === 'waiting' && myBet) {
    btnClass = 'bg-gradient-to-b from-rose-500 to-rose-700 hover:brightness-110 text-white shadow-[0_0_15px_rgba(225,29,72,0.45)]';
    btnTopText = 'বাতিল করুন';
    btnSubText = `${myBet.amount.toFixed(2)} ৳`;
  } else if (phase === 'flying') {
    if (myBet && !myBet.cashedOut) {
      const liveWin = (myBet.amount * multiplier).toFixed(2);
      btnClass = 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 hover:brightness-110 text-slate-950 shadow-[0_0_22px_rgba(245,158,11,0.75)] animate-pulse';
      btnTopText = 'ক্যাশ আউট';
      btnSubText = `${liveWin} ৳`;
    } else if (myBet && myBet.cashedOut) {
      btnClass = 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300';
      btnTopText = `জিতেছেন @ ${myBet.cashoutMultiplier}x`;
      btnSubText = `+${myBet.winAmount.toFixed(2)} ৳`;
      disabled = true;
    } else {
      btnClass = 'bg-[#25262c] text-slate-500 border border-[#32333b]';
      btnTopText = 'উড়ছে...';
      btnSubText = 'পরবর্তী রাউন্ড';
      disabled = true;
    }
  } else if (phase === 'crashed') {
    btnClass = 'bg-[#25262c] text-slate-500 border border-[#32333b]';
    btnTopText = 'অপেক্ষা করুন';
    btnSubText = 'নতুন রাউন্ড';
    disabled = true;
  }

  return (
    <div className="bg-[#1b1c20] border border-[#2c2d35] rounded-2xl p-3 space-y-2.5 shadow-lg">
      {/* Bet / Auto Tabs */}
      <div className="flex items-center justify-between">
        <div className="bg-[#121316] p-0.5 rounded-full flex items-center border border-[#2c2d35] mx-auto">
          <button
            onClick={() => setModeTab('bet')}
            className={`px-6 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              modeTab === 'bet' ? 'bg-[#2c2d35] text-white' : 'text-slate-400'
            }`}
          >
            বাজি
          </button>
          <button
            onClick={() => setModeTab('auto')}
            className={`px-6 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
              modeTab === 'auto' ? 'bg-[#2c2d35] text-white' : 'text-slate-400'
            }`}
          >
            অটো
          </button>
        </div>
      </div>

      {/* Main Controls Row */}
      <div className="flex items-stretch gap-2.5">
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between bg-[#121316] border border-[#2c2d35] rounded-full px-2 py-1">
            <button
              onClick={() => adjustAmount(-10)}
              disabled={!!myBet}
              className="w-6 h-6 rounded-full bg-[#2c2d35] hover:bg-slate-600 text-white font-bold text-sm flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              -
            </button>
            <input
              type="number"
              min="10"
              max="10000"
              value={amount}
              disabled={!!myBet}
              onChange={(e) => setAmount(Math.max(10, parseFloat(e.target.value) || 10))}
              className="w-16 bg-transparent text-center text-white font-mono font-bold text-sm focus:outline-none"
            />
            <button
              onClick={() => adjustAmount(10)}
              disabled={!!myBet}
              className="w-6 h-6 rounded-full bg-[#2c2d35] hover:bg-slate-600 text-white font-bold text-sm flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              +
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {QUICK_AMOUNTS.map((q) => (
              <button
                key={q}
                disabled={!!myBet}
                onClick={() => setAmount(q)}
                className="py-1 rounded-full bg-[#121316] hover:bg-[#2c2d35] border border-[#2c2d35] text-[11px] font-mono font-bold text-slate-300 transition disabled:opacity-40 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleMainAction}
          disabled={disabled}
          className={`w-[45%] rounded-2xl flex flex-col items-center justify-center px-3 py-2 font-black transition active:scale-95 cursor-pointer ${btnClass}`}
        >
          <span className="text-sm leading-tight">{btnTopText}</span>
          <span className="text-xs font-mono opacity-95 mt-0.5">{btnSubText}</span>
        </button>
      </div>

      {modeTab === 'auto' && (
        <div className="flex items-center justify-between pt-1.5 border-t border-[#2c2d35] text-xs">
          <label className="flex items-center gap-2 text-slate-300 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={autoCashoutEnabled}
              disabled={!!myBet}
              onChange={(e) => setAutoCashoutEnabled(e.target.checked)}
              className="accent-emerald-500 w-4 h-4"
            />
            <span>অটো ক্যাশ আউট</span>
          </label>
          <div className="flex items-center gap-1 bg-[#121316] border border-[#2c2d35] rounded-full px-2.5 py-0.5">
            <input
              type="number"
              step="0.10"
              min="1.10"
              max="50"
              value={autoCashoutMult}
              disabled={!!myBet}
              onChange={(e) => setAutoCashoutMult(e.target.value)}
              className="w-14 bg-transparent text-right text-amber-400 font-mono font-bold text-xs focus:outline-none"
            />
            <span className="text-slate-400 font-mono text-xs">x</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AviatorGameView({ currentUser, socket, onLeave, onBalanceChange, onOpenWallet }) {
  const [phase, setPhase] = useState('waiting');
  const [multiplier, setMultiplier] = useState(1.00);
  const [crashPoint, setCrashPoint] = useState(null);
  const [waitTimeLeft, setWaitTimeLeft] = useState(5);
  const [history, setHistory] = useState([1.20, 1.15, 1.96, 2.20, 1.25, 1.05, 4.74, 11.59]);
  const [bets, setBets] = useState([]);
  const [balance, setBalance] = useState(currentUser?.balance || 0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [feedTab, setFeedTab] = useState('all'); // 'all' | 'mine' | 'top'
  const [errorMsg, setErrorMsg] = useState('');
  const [winBanner, setWinBanner] = useState('');

  const prevPhaseRef = useRef('waiting');

  useEffect(() => {
    setBalance(currentUser?.balance || 0);
  }, [currentUser?.balance]);

  useEffect(() => {
    sound.enabled = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!socket) return;

    socket.emit('aviator_get_state');

    socket.on('aviator_state', (st) => {
      if (st.phase === 'flying' && prevPhaseRef.current !== 'flying') {
        sound.playPlaneTakeoff();
      }
      prevPhaseRef.current = st.phase;
      setPhase(st.phase);
      setMultiplier(st.multiplier || 1.00);
      setCrashPoint(st.crashPoint || null);
      setWaitTimeLeft(st.waitTimeLeft ?? 5);
      if (st.history) setHistory(st.history);
      if (st.bets) setBets(st.bets);
    });

    socket.on('aviator_wait', ({ waitTimeLeft: wt }) => {
      setWaitTimeLeft(wt);
    });

    socket.on('aviator_tick', ({ multiplier: mult, bets: updatedBets }) => {
      setMultiplier(mult);
      if (updatedBets) setBets(updatedBets);
    });

    socket.on('aviator_crashed', ({ crashPoint: cp, history: hist, bets: finalBets }) => {
      prevPhaseRef.current = 'crashed';
      setPhase('crashed');
      setMultiplier(cp);
      setCrashPoint(cp);
      if (hist) setHistory(hist);
      if (finalBets) setBets(finalBets);
      sound.playCrash();
    });

    socket.on('aviator_bets_update', ({ bets: updatedBets }) => {
      if (updatedBets) setBets(updatedBets);
    });

    socket.on('aviator_bet_placed', ({ newBalance }) => {
      setErrorMsg('');
      if (newBalance !== undefined) setBalance(newBalance);
      if (onBalanceChange) onBalanceChange();
    });

    socket.on('aviator_bet_cancelled', ({ newBalance }) => {
      if (newBalance !== undefined) setBalance(newBalance);
      if (onBalanceChange) onBalanceChange();
    });

    socket.on('aviator_cashout_success', ({ userId, multiplier: m, winAmount, newBalance, bets: updatedBets }) => {
      if (updatedBets) setBets(updatedBets);
      if (userId === currentUser?.id) {
        sound.playCashout();
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        setWinBanner(`🎉 ক্যাশ আউট সফল! +${winAmount.toFixed(2)} ৳ (${m}x)`);
        if (newBalance !== undefined) setBalance(newBalance);
        if (onBalanceChange) onBalanceChange();
        setTimeout(() => setWinBanner(''), 3000);
      }
    });

    socket.on('aviator_error', (msg) => {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 3500);
    });

    return () => {
      socket.off('aviator_state');
      socket.off('aviator_wait');
      socket.off('aviator_tick');
      socket.off('aviator_crashed');
      socket.off('aviator_bets_update');
      socket.off('aviator_bet_placed');
      socket.off('aviator_bet_cancelled');
      socket.off('aviator_cashout_success');
      socket.off('aviator_error');
    };
  }, [socket, currentUser?.id]);

  const handlePlaceBet = (slot, amount, autoCashout) => {
    if (!socket || !currentUser) return;
    socket.emit('aviator_place_bet', {
      userId: currentUser.id,
      slot,
      amount,
      autoCashout
    });
  };

  const handleCancelBet = (slot) => {
    if (!socket || !currentUser) return;
    socket.emit('aviator_cancel_bet', {
      userId: currentUser.id,
      slot
    });
  };

  const handleCashout = (slot) => {
    if (!socket || !currentUser) return;
    socket.emit('aviator_cashout', {
      userId: currentUser.id,
      slot
    });
  };

  const mySlot0Bet = bets.find((b) => b.userId === currentUser?.id && b.slot === 0);
  const mySlot1Bet = bets.find((b) => b.userId === currentUser?.id && b.slot === 1);

  const getHistColor = (val) => {
    if (val >= 10) return 'text-pink-400 bg-pink-500/10 border-pink-500/30';
    if (val >= 2) return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
    return 'text-sky-400 bg-sky-500/10 border-sky-500/30';
  };

  const filteredBets = feedTab === 'mine'
    ? bets.filter((b) => b.userId === currentUser?.id)
    : feedTab === 'top'
    ? [...bets].sort((a, b) => (b.winAmount || b.amount) - (a.winAmount || a.amount))
    : bets;

  const totalRoundWin = bets.reduce((sum, b) => sum + (b.winAmount || 0), 0);
  const cashedCount = bets.filter((b) => b.cashedOut).length;

  return (
    <div className="max-w-lg mx-auto px-2 pb-12 text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between py-2 mb-1">
        <div className="flex items-center gap-2">
          <button
            onClick={onLeave}
            className="p-1.5 rounded-lg bg-[#1b1c20] hover:bg-[#2c2d35] text-slate-300 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xl font-black italic tracking-tight text-[#e11d48]">
            Aviator
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenWallet && onOpenWallet({ tab: 'deposit' })}
            className="px-3 py-1 rounded-full bg-[#1b1c20] border border-[#2c2d35] text-xs font-mono font-black text-emerald-400 cursor-pointer"
          >
            {balance.toFixed(2)} ৳
          </button>
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1.5 rounded-lg bg-[#1b1c20] hover:bg-[#2c2d35] text-slate-300 transition cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
        </div>
      </div>

      {/* Multiplier History Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1.5 mb-2">
        {history.slice(0, 14).map((val, idx) => (
          <span
            key={idx}
            className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border shrink-0 ${getHistColor(val)}`}
          >
            {Number(val).toFixed(2)}x
          </span>
        ))}
      </div>

      {/* 60fps Canvas Flight Stage */}
      <AviatorFlightCanvas
        phase={phase}
        multiplier={multiplier}
        crashPoint={crashPoint}
        waitTimeLeft={waitTimeLeft}
        betsCount={bets.length}
      />

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="mb-2 px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold text-center">
          {errorMsg}
        </div>
      )}
      {winBanner && (
        <div className="mb-2 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black text-center animate-bounce">
          {winBanner}
        </div>
      )}

      {/* Dual Bet Panels */}
      <div className="space-y-2.5 mb-4">
        <BetPanel
          slot={0}
          phase={phase}
          multiplier={multiplier}
          myBet={mySlot0Bet}
          onPlaceBet={handlePlaceBet}
          onCancelBet={handleCancelBet}
          onCashout={handleCashout}
        />
        <BetPanel
          slot={1}
          phase={phase}
          multiplier={multiplier}
          myBet={mySlot1Bet}
          onPlaceBet={handlePlaceBet}
          onCancelBet={handleCancelBet}
          onCashout={handleCashout}
        />
      </div>

      {/* Bottom Live Bets Table (Matching Spribe Aviator) */}
      <div className="bg-[#1b1c20] border border-[#2c2d35] rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1 bg-[#121316] p-0.5 rounded-full border border-[#2c2d35]">
            {[
              { id: 'all', label: 'সকল বাজি' },
              { id: 'mine', label: 'আমার বাজি' },
              { id: 'top', label: 'শীর্ষ' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setFeedTab(t.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                  feedTab === t.id ? 'bg-[#2c2d35] text-white' : 'text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block">মোট জয়</span>
            <span className="text-xs font-mono font-black text-emerald-400">{totalRoundWin.toFixed(2)} ৳</span>
          </div>
        </div>

        {/* Live Progress Strip */}
        <div className="mb-2.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
            <span>{cashedCount}/{bets.length} ক্যাশ আউট</span>
            <span>লাইভ রাউন্ড</span>
          </div>
          <div className="w-full h-1 bg-[#121316] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${bets.length ? (cashedCount / bets.length) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div className="space-y-1 max-h-52 overflow-y-auto no-scrollbar text-xs">
          {filteredBets.length === 0 ? (
            <div className="text-center text-slate-500 py-4 text-[11px]">কোনো বাজি নেই</div>
          ) : (
            filteredBets.map((b) => (
              <div
                key={b.id}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl ${
                  b.cashedOut
                    ? 'bg-emerald-500/10 border border-emerald-500/30'
                    : 'bg-[#121316] border border-[#22232a]'
                }`}
              >
                <span className="font-bold text-slate-300 truncate max-w-[110px]">
                  {b.userId === currentUser?.id ? `${b.username} (আপনি)` : b.username}
                </span>
                <span className="font-mono text-slate-400">{b.amount} ৳</span>
                <span className="font-mono font-bold text-sky-400">
                  {b.cashedOut ? `${b.cashoutMultiplier}x` : '—'}
                </span>
                <span className="font-mono font-black text-emerald-400 min-w-[60px] text-right">
                  {b.cashedOut ? `${b.winAmount.toFixed(2)} ৳` : '—'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
