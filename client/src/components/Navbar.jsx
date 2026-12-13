import React from 'react';
import { Plus } from 'lucide-react';

export default function Navbar({
  currentUser,
  onlineCount = 1,
  onOpenAuth,
  onOpenWallet,
  onOpenProfile
}) {
  return (
    <header className="sticky top-0 z-40 bg-[#0a0b0f]/95 backdrop-blur-md border-b border-slate-800/70 px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-2">
      {/* Brand Logo (Odds96 style warm gold wordmark) */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          onClick={() => {
            window.history.pushState({}, '', '/');
            window.location.reload();
          }}
          className="flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <span className="font-black text-xl sm:text-2xl tracking-tight text-[#f6c98e] leading-none">
            bd999
          </span>
          <span className="text-[9px] bg-[#f6c98e]/15 text-[#f6c98e] px-1.5 py-0.5 rounded border border-[#f6c98e]/30 font-bold uppercase">
            .live
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#161922] border border-slate-800 text-[10px] text-slate-400 font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{onlineCount} Online</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {currentUser ? (
          <>
            <div className="flex items-center gap-2 bg-[#161922] border border-slate-800 pl-3 pr-1 py-1 rounded-xl shadow-sm">
              <button
                onClick={() => onOpenWallet({ tab: 'history' })}
                className="text-xs font-black font-mono text-white whitespace-nowrap cursor-pointer"
                title="Transaction History"
              >
                ৳ {(currentUser.balance || 0).toFixed(2)}
              </button>

              <button
                onClick={() => onOpenWallet({ tab: 'deposit' })}
                title="Deposit"
                className="w-7 h-7 rounded-lg bg-[#f6c98e] hover:bg-[#f5b867] text-slate-950 font-black flex items-center justify-center transition cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.8]" />
              </button>
            </div>

            <button
              onClick={onOpenProfile}
              title="Account"
              className="w-9 h-9 rounded-xl bg-[#161922] hover:bg-slate-800 border border-slate-800 flex items-center justify-center font-black text-[#f6c98e] text-xs transition cursor-pointer shrink-0"
            >
              {(currentUser.username || 'PL').slice(0, 2).toUpperCase()}
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-1.5 rounded-xl bg-[#161922] hover:bg-slate-800 border border-[#f6c98e]/60 text-white font-bold text-xs transition cursor-pointer"
            >
              Log In
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="px-3.5 py-1.5 rounded-xl bg-[#f6c98e] hover:bg-[#f5b867] text-slate-950 font-black text-xs shadow-md transition cursor-pointer"
            >
              Join Us
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
