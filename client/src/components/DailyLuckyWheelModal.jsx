import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { X, Sparkles, Gift } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { sound } from '../utils/sound';

const WHEEL_PRIZES = [5, 10, 20, 50, 100, 250, 500];
const SLICE_COLORS = [
  '#dc2626', // 5 - Red
  '#2563eb', // 10 - Blue
  '#16a34a', // 20 - Emerald (Default Winner)
  '#d97706', // 50 - Amber
  '#7c3aed', // 100 - Purple
  '#db2777', // 250 - Pink
  '#ca8a04'  // 500 - Gold
];

export default function DailyLuckyWheelModal({ isOpen, onClose, onClaimed }) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonAmount, setWonAmount] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const sliceAngle = 360 / WHEEL_PRIZES.length;

  const handleSpin = async () => {
    if (spinning || wonAmount !== null) return;
    setError('');
    setSpinning(true);
    sound.playClick();

    // Target index 2 (20 BDT) directly under top pointer (12 o'clock)
    const targetIdx = 2;
    const targetCenterOffset = (targetIdx + 0.5) * sliceAngle;
    const finalDeg = 360 * 6 - targetCenterOffset;
    setRotation(finalDeg);

    try {
      const [res] = await Promise.all([
        apiFetch('/api/wallet/claim-daily', { method: 'POST' }),
        new Promise(r => setTimeout(r, 3300))
      ]);

      setWonAmount(res.amount || 20);
      sound.playWin();
      try {
        confetti({ particleCount: 90, spread: 70, origin: { y: 0.55 } });
      } catch {}
      if (onClaimed) onClaimed();
    } catch (err) {
      setError(err.message || 'Already claimed today!');
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#1a1033] via-[#0f172a] to-[#070b14] border-2 border-amber-400/70 shadow-[0_0_50px_rgba(245,158,11,0.35)] p-5 text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={spinning}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black mb-2">
          <Sparkles className="w-3.5 h-3.5" /> DAILY LUCKY WHEEL
        </div>
        <h3 className="text-xl font-black text-white leading-tight">
          Spin &amp; Win Free Cash!
        </h3>
        <p className="text-xs text-slate-300 mt-1">
          Every player gets 1 free spin daily (up to 500 BDT).
        </p>

        {/* Wheel Container */}
        <div className="relative mx-auto my-5 w-60 h-60 flex items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-yellow-300 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]" />

          {/* Spinning SVG Wheel */}
          <div
            className="w-56 h-56 rounded-full border-[5px] border-amber-400 shadow-[0_0_30px_rgba(250,204,21,0.45)] overflow-hidden"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.2s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none'
            }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {WHEEL_PRIZES.map((prize, idx) => {
                const startA = (idx * sliceAngle - 90) * (Math.PI / 180);
                const endA = ((idx + 1) * sliceAngle - 90) * (Math.PI / 180);
                const x1 = 50 + 50 * Math.cos(startA);
                const y1 = 50 + 50 * Math.sin(startA);
                const x2 = 50 + 50 * Math.cos(endA);
                const y2 = 50 + 50 * Math.sin(endA);
                const midA = ((idx + 0.5) * sliceAngle - 90) * (Math.PI / 180);
                const tx = 50 + 33 * Math.cos(midA);
                const ty = 50 + 33 * Math.sin(midA);
                return (
                  <g key={prize}>
                    <path
                      d={`M50,50 L${x1},${y1} A50,50 0 0,1 ${x2},${y2} Z`}
                      fill={SLICE_COLORS[idx]}
                      stroke="#fef08a"
                      strokeWidth="0.9"
                    />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#ffffff"
                      fontSize="7.2"
                      fontWeight="900"
                    >
                      ৳{prize}
                    </text>
                  </g>
                );
              })}
              <circle cx="50" cy="50" r="13" fill="#f59e0b" stroke="#fef9c3" strokeWidth="2" />
              <text x="50" y="51" textAnchor="middle" dominantBaseline="middle" fill="#451a03" fontSize="9" fontWeight="900">
                BD999
              </text>
            </svg>
          </div>
        </div>

        {/* Status / Result */}
        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
            {error}
          </div>
        )}

        {wonAmount !== null ? (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-sm">
              🎉 Congratulations! +{wonAmount} BDT added to your wallet!
            </div>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-black text-sm cursor-pointer"
            >
              Awesome, Continue →
            </button>
          </div>
        ) : (
          <button
            onClick={handleSpin}
            disabled={spinning}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Gift className="w-4 h-4" />
            {spinning ? 'Spinning Lucky Wheel...' : 'SPIN & WIN NOW'}
          </button>
        )}
      </div>
    </div>
  );
}
