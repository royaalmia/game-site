import React from 'react';

export function BrandLogo({ size = 'md', animated = false }) {
  const iconDim = size === 'xl' ? 'w-20 h-20' : size === 'lg' ? 'w-12 h-12' : 'w-8 h-8';
  const textSize = size === 'xl' ? 'text-4xl' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* 24K Gold Shield & Crown Emblem */}
      <div className={`relative ${iconDim} flex items-center justify-center shrink-0 ${animated ? 'animate-pulse' : ''}`}>
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_4px_14px_rgba(246,201,142,0.45)]">
          <defs>
            <linearGradient id="bdGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#f6c98e" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="bdShield" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e2436" />
              <stop offset="100%" stopColor="#090b10" />
            </linearGradient>
          </defs>
          {/* Outer Shield */}
          <path
            d="M32 4 L56 13 V31 C56 46 45.5 56.5 32 60 C18.5 56.5 8 46 8 31 V13 Z"
            fill="url(#bdShield)"
            stroke="url(#bdGold)"
            strokeWidth="3.2"
          />
          {/* Inner Crown */}
          <path
            d="M19 36 L17 22 L26 28 L32 17 L38 28 L47 22 L45 36 Z"
            fill="url(#bdGold)"
          />
          <rect x="20" y="38" width="24" height="4" rx="2" fill="url(#bdGold)" />
          {/* Royal Gem */}
          <circle cx="32" cy="29" r="2.6" fill="#0f172a" />
        </svg>
      </div>

      {/* Wordmark */}
      <div className="flex items-center gap-1.5 leading-none">
        <span className={`${textSize} font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#fef3c7] via-[#f6c98e] to-[#d97706]`}>
          bd999
        </span>
        <span className="text-[9px] bg-[#f6c98e]/15 text-[#f6c98e] px-1.5 py-0.5 rounded border border-[#f6c98e]/35 font-black uppercase tracking-wider">
          .live
        </span>
      </div>
    </div>
  );
}

export function BrandLoadingOverlay({ label = 'Loading...' }) {
  return (
    <div className="fixed inset-0 z-[100] bg-[#0a0b0f] flex flex-col items-center justify-center p-6 select-none">
      <div className="relative flex flex-col items-center gap-5">
        <div className="absolute -inset-10 bg-[#f6c98e]/10 rounded-full blur-3xl animate-pulse pointer-events-none" />
        <BrandLogo size="xl" animated={true} />
        <div className="w-48 h-1.5 bg-[#161922] rounded-full overflow-hidden border border-slate-800">
          <div className="h-full bg-gradient-to-r from-[#d97706] via-[#f6c98e] to-[#fef08a] rounded-full animate-[loadingBar_1.1s_ease-in-out_infinite]" style={{ width: '65%' }} />
        </div>
        <span className="text-xs font-bold tracking-widest uppercase text-[#f6c98e]/80 animate-pulse">
          {label}
        </span>
      </div>
      <style>{`
        @keyframes loadingBar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
}
