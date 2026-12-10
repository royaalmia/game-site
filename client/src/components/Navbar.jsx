import React from 'react';
import { Wallet, LogIn, Plus, Gamepad2 } from 'lucide-react';

export default function Navbar({
  currentUser,
  onlineCount = 1,
  onOpenAuth,
  onOpenWallet,
  onOpenProfile
}) {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-2">
      {/* Brand Logo */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          onClick={() => {
            window.history.pushState({}, '', '/');
            window.location.reload();
          }}
          className="flex items-center gap-2 cursor-pointer group shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-slate-950 shadow-lg glow-gold group-hover:scale-105 transition-transform">
            <Gamepad2 className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div className="whitespace-nowrap">
            <span className="font-black text-base sm:text-lg text-white tracking-wide flex items-center gap-1 leading-none">
              BD<span className="text-amber-400">999</span>
              <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-bold">
                .LIVE
              </span>
            </span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{onlineCount} Online</span>
        </div>
      </div>

      {/* Right Controls (Clean & Uncluttered) */}
      <div className="flex items-center gap-2 shrink-0">
        {currentUser ? (
          <>
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 pl-3 pr-1.5 py-1 rounded-2xl shadow-sm">
              <button
                onClick={() => onOpenWallet({ tab: 'history' })}
                className="flex items-center gap-1.5 text-left cursor-pointer"
                title="View Wallet & History"
              >
                <Wallet className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-xs font-black font-mono text-emerald-400 whitespace-nowrap">
                  {(currentUser.balance || 0).toFixed(2)} BDT
                </span>
              </button>

              <button
                onClick={() => onOpenWallet({ tab: 'deposit' })}
                title="Recharge Balance"
                className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center gap-1 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Recharge</span>
              </button>
            </div>

            <button
              onClick={onOpenProfile}
              title="Profile"
              className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center font-black text-amber-400 text-xs transition cursor-pointer shrink-0"
            >
              {(currentUser.username || 'PL').slice(0, 2).toUpperCase()}
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4 text-amber-400" /> Login
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-lg glow-gold transition cursor-pointer hidden sm:flex items-center gap-1"
            >
              Sign Up
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
