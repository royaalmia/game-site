import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy, Users, ShieldCheck, Sparkles,
  ChevronLeft, ChevronRight, ArrowRight, Coins, Gift
} from 'lucide-react';
import { apiFetch } from '../utils/api';

const DEFAULT_SLIDES = [
  {
    id: 'welcome',
    badge: '50 BDT FREE BONUS',
    badgeColor: 'bg-amber-400/20 text-amber-200 border-amber-400/40',
    title: 'Register Now & Claim 50 BDT Instant Bonus!',
    subtitle: 'Create your bd999.live account and start playing Ludo, Super Ace & JetX immediately.',
    ctaText: 'Claim Bonus',
    ctaAction: 'deposit',
    icon: Gift,
    gradient: 'from-[#92400e] via-[#451a03] to-[#090d16]'
  },
  {
    id: 'deposit',
    badge: '100% CASHBACK OFFER',
    badgeColor: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/40',
    title: '100% Instant Bonus on First Deposit',
    subtitle: 'Fast bKash, Nagad & Rocket deposits with 15–45 min guaranteed withdrawals.',
    ctaText: 'Deposit Now',
    ctaAction: 'deposit',
    icon: Coins,
    gradient: 'from-[#065f46] via-[#064e3b] to-[#090d16]'
  },
  {
    id: 'tournament',
    badge: 'MEGA TOURNAMENT',
    badgeColor: 'bg-purple-400/20 text-purple-200 border-purple-400/40',
    title: '50,000 BDT Grand Ludo & Casino Cup',
    subtitle: 'Join daily leaderboard tournaments and win big cash prizes.',
    ctaText: 'Join Now',
    ctaAction: 'tournament',
    icon: Trophy,
    gradient: 'from-[#4c1d95] via-[#2e1065] to-[#090d16]'
  },
  {
    id: 'escrow',
    badge: '100% FAIR PLAY',
    badgeColor: 'bg-rose-400/20 text-rose-200 border-rose-400/40',
    title: 'Invite Friends & Earn 10 BDT Per Referral',
    subtitle: 'Share your referral link and earn instant cash rewards on every signup.',
    ctaText: 'Invite Friends',
    ctaAction: 'refer',
    icon: ShieldCheck,
    gradient: 'from-[#881337] via-[#4c0519] to-[#090d16]'
  }
];

const ICON_BY_ACTION = {
  deposit: Coins,
  tournament: Trophy,
  refer: Users,
  play: ShieldCheck
};

export default function HomeSlider({
  onSelectAction,
  onOpenWallet,
  onOpenTournaments,
  onOpenAuth,
  currentUser
}) {
  const [slides, setSlides] = useState(DEFAULT_SLIDES);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  useEffect(() => {
    let active = true;
    apiFetch('/api/casino/config')
      .then(cfg => {
        if (!active) return;
        const custom = Array.isArray(cfg?.banners)
          ? cfg.banners.filter(b => b && b.enabled !== false && (b.image || b.title))
          : [];
        if (custom.length > 0) {
          setSlides(
            custom.map((b, i) => ({
              id: b.id || `banner-${i}`,
              badge: b.badge || 'BD999 PROMO',
              badgeColor: 'bg-amber-400/25 text-amber-200 border-amber-300/40',
              title: b.title || '',
              subtitle: b.subtitle || '',
              ctaText: b.ctaText || 'Play Now',
              ctaAction: b.ctaAction || 'play',
              image: b.image || '',
              icon: ICON_BY_ACTION[b.ctaAction] || Sparkles,
              gradient: b.gradient || 'from-[#1e3a8a] via-[#0f172a] to-[#090d16]'
            }))
          );
          setCurrentIdx(0);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIdx(prev => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isPaused, slides.length]);

  const handleNext = () => setCurrentIdx(prev => (prev + 1) % slides.length);
  const handlePrev = () => setCurrentIdx(prev => (prev - 1 + slides.length) % slides.length);

  const handleTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchMove = (e) => { touchEndX.current = e.touches[0].clientX; };
  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) handleNext();
    else if (diff < -50) handlePrev();
  };

  const handleSlideClick = (slide) => {
    if (slide.ctaAction === 'deposit') {
      if (!currentUser) return onOpenAuth();
      onOpenWallet({ tab: 'deposit' });
    } else if (slide.ctaAction === 'tournament') {
      onOpenTournaments();
    } else if (slide.ctaAction === 'refer') {
      if (!currentUser) return onOpenAuth();
      if (onSelectAction) onSelectAction('profile');
    } else if (slide.ctaAction === 'play') {
      if (onSelectAction) onSelectAction('games');
    }
  };

  const activeSlide = slides[currentIdx] || slides[0];
  const IconComponent = activeSlide.icon || Sparkles;

  return (
    <div
      className="relative rounded-3xl overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.65)] border border-white/10 select-none group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`relative min-h-[185px] sm:min-h-[205px] p-5 sm:p-6 flex flex-col justify-between transition-all duration-500 ${
          activeSlide.image ? 'bg-slate-950' : `bg-gradient-to-br ${activeSlide.gradient}`
        }`}
      >
        {/* Uploaded Full-Bleed Banner Image */}
        {activeSlide.image ? (
          <>
            <img
              src={activeSlide.image}
              alt={activeSlide.title || 'Banner'}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
          </>
        ) : (
          <>
            {/* Ambient Glow + Shimmer */}
            <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />
            <div className="absolute right-5 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none text-white">
              <IconComponent className="w-28 h-28" />
            </div>
          </>
        )}

        {/* Top Tag & Slide Counter */}
        <div className="flex items-center justify-between relative z-10">
          {activeSlide.badge ? (
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${activeSlide.badgeColor} shadow-md backdrop-blur-md`}>
              <Sparkles className="w-3.5 h-3.5" />
              {activeSlide.badge}
            </span>
          ) : <span />}
          <span className="text-[10px] font-mono text-slate-200 bg-black/55 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15">
            {currentIdx + 1}/{slides.length}
          </span>
        </div>

        {/* Content */}
        {(activeSlide.title || activeSlide.subtitle) && (
          <div className="relative z-10 my-2 space-y-1 max-w-[88%] sm:max-w-md">
            {activeSlide.title && (
              <h2 className="text-base sm:text-xl font-black text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {activeSlide.title}
              </h2>
            )}
            {activeSlide.subtitle && (
              <p className="text-xs text-slate-200 leading-snug line-clamp-2 drop-shadow">
                {activeSlide.subtitle}
              </p>
            )}
          </div>
        )}

        {/* Action Button & Dots */}
        <div className="relative z-10 pt-1 flex items-center justify-between">
          <button
            onClick={() => handleSlideClick(activeSlide)}
            className="px-4 py-2 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center gap-1.5 transition transform active:scale-95 cursor-pointer"
          >
            <span>{activeSlide.ctaText || 'Play Now'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIdx(idx)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  currentIdx === idx
                    ? 'w-6 h-2 bg-amber-400 shadow-sm'
                    : 'w-2 h-2 bg-white/40 hover:bg-white/70'
                }`}
                title={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Left / Right Arrow Controls */}
        {slides.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/85 border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
              title="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={handleNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/85 border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
              title="Next Slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
