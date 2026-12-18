import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import HomeDashboard from './components/HomeDashboard';
import GameLobby from './components/GameLobby';
import PlayerProfileExpanded from './components/PlayerProfileExpanded';
import SuperAdminApp from './components/SuperAdminApp';
import AdminGatewayLogin from './components/AdminGatewayLogin';
import PracticeModeView from './components/games/PracticeModeView';
import LudoGameView from './components/games/LudoGameView';
import ChessGameView from './components/games/ChessGameView';
import CarromGameView from './components/games/CarromGameView';
import SuperAceView from './components/games/SuperAceView';
import AviatorGameView from './components/games/AviatorGameView';
import Crazy777View from './components/games/Crazy777View';
import FortuneGemsView from './components/games/FortuneGemsView';
import JetXView from './components/games/JetXView';
import MoneyComingView from './components/games/MoneyComingView';
import WalletModal from './components/WalletModal';
import AuthModal from './components/AuthModal';
import FriendsModal from './components/FriendsModal';
import LeaderboardModal from './components/LeaderboardModal';
import TournamentsModal from './components/TournamentsModal';
import DisputesModal from './components/DisputesModal';
import DailyLuckyWheelModal from './components/DailyLuckyWheelModal';
import InvitePopupModal from './components/InvitePopupModal';
import FloatingAiChat from './components/FloatingAiChat';
import { BrandLoadingOverlay } from './components/BrandLogo';
import confetti from 'canvas-confetti';
import { sound } from './utils/sound';
import { apiFetch, getSocket, setAuthToken } from './utils/api';
import { translations } from './utils/i18n';

export default function App() {
  const [lang, setLang] = useState('en');
  const [siteLoading, setSiteLoading] = useState(true);
  const [gameLoadingLabel, setGameLoadingLabel] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [dailyWheelOpen, setDailyWheelOpen] = useState(false);
  const [dailyWheelDismissed, setDailyWheelDismissed] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [matchConnectedSplash, setMatchConnectedSplash] = useState(null);

  const requestExitGame = () => setExitConfirmOpen(true);
  const confirmExitGame = () => {
    setExitConfirmOpen(false);
    if (view === 'game') {
      if (socket && currentMatch?.id && currentUser?.id) {
        socket.emit('forfeit_match', { roomId: currentMatch.id, userId: currentUser.id });
      }
      handleLeaveGame();
    } else {
      setView('main');
    }
  };

  useEffect(() => {
    const t = setTimeout(() => setSiteLoading(false), 750);
    return () => clearTimeout(t);
  }, []);

  const launchViewWithLoader = (nextView, label = 'Loading Game Arena...') => {
    setGameLoadingLabel(label);
    setTimeout(() => {
      setView(nextView);
      setGameLoadingLabel('');
    }, 650);
  };
  const [gameStatuses, setGameStatuses] = useState({
    ludo: 'on',
    chess: 'on',
    carrom: 'on',
    super_ace: 'on',
    aviator: 'on',
    crazy777: 'on',
    fortune_gems: 'on',
    jetx: 'on',
    money_coming: 'on'
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ludu_user') || 'null');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!currentUser || currentUser.isAdmin || dailyWheelDismissed) return;
    if (window.location.pathname.toLowerCase().startsWith('/admin')) return;
    const todayStr = new Date().toISOString().split('T')[0];
    if (currentUser.lastDailyBonusDate === todayStr) return;
    const t = setTimeout(() => setDailyWheelOpen(true), 1200);
    return () => clearTimeout(t);
  }, [currentUser?.id, currentUser?.lastDailyBonusDate, dailyWheelDismissed]);

  const parseRoute = (pathname) => {
    const p = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
    if (p === '/admin' || p.startsWith('/admin/')) return { isAdmin: true, tab: 'home', profileSection: 'menu' };
    if (p === '/games') return { isAdmin: false, tab: 'games', profileSection: 'menu' };
    if (p === '/friends') return { isAdmin: false, tab: 'friends', profileSection: 'menu' };
    if (p === '/recharge') return { isAdmin: false, tab: 'recharge', profileSection: 'menu' };
    if (p === '/withdraw') return { isAdmin: false, tab: 'withdraw', profileSection: 'menu' };
    if (p === '/profile/myprofile') return { isAdmin: false, tab: 'profile', profileSection: 'myprofile' };
    if (p === '/profile/history') return { isAdmin: false, tab: 'profile', profileSection: 'history' };
    if (p === '/profile') return { isAdmin: false, tab: 'profile', profileSection: 'menu' };
    return { isAdmin: false, tab: 'home', profileSection: 'menu' };
  };

  // Dedicated Secret /admin & /pay Route Detection
  const [isAdminRoute, setIsAdminRoute] = useState(() => {
    const p = window.location.pathname.toLowerCase();
    return p === '/admin' || p.startsWith('/admin/') || window.location.hash.toLowerCase() === '#admin';
  });
  const isPayRoute = window.location.pathname.toLowerCase().replace(/\/+$/, '') === '/pay';

  // Mobile Bottom Navigation Tab: 'home' | 'games' | 'recharge' | 'withdraw' | 'friends' | 'profile'
  const [activeTab, setActiveTab] = useState(() => {
    const r = parseRoute(window.location.pathname);
    return r.tab;
  });
  const [profileSection, setProfileSection] = useState(() => {
    const r = parseRoute(window.location.pathname);
    return r.profileSection;
  });
  const [view, setView] = useState(() => {
    const savedView = sessionStorage.getItem('ludu_active_view');
    const hasUser = Boolean(localStorage.getItem('ludu_user'));
    if (savedView === 'practice') return 'practice';
    const instantGames = ['super_ace', 'aviator', 'crazy777', 'fortune_gems', 'jetx', 'money_coming'];
    if (hasUser && instantGames.includes(savedView)) return savedView;
    return 'main';
  }); // 'main' | 'game' | 'practice' | 'super_ace' | 'aviator' | 'crazy777' | 'fortune_gems' | 'jetx' | 'money_coming'
  const [selectedGameForLobby, setSelectedGameForLobby] = useState('ludo');

  useEffect(() => {
    sessionStorage.setItem('ludu_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (view !== 'game') {
      sessionStorage.setItem('ludu_active_view', view);
    }
  }, [view]);

  const [currentMatch, setCurrentMatch] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [socket, setSocket] = useState(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [friends, setFriends] = useState([]);
  const [tournaments, setTournaments] = useState([]);

  // Modals & Cashier Config
  const [walletModalConfig, setWalletModalConfig] = useState({
    isOpen: false,
    tab: 'deposit',
    amount: ''
  });
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: 'login' });
  const [welcomeBonusUser, setWelcomeBonusUser] = useState(null);
  const [tournamentsModalOpen, setTournamentsModalOpen] = useState(false);
  const [disputesModalOpen, setDisputesModalOpen] = useState(false);

  const handleOpenAuth = (mode = 'login') => {
    setAuthModal({
      isOpen: true,
      mode: typeof mode === 'string' ? mode : 'login'
    });
  };

  // Incoming Match Challenge
  const [incomingInvite, setIncomingInvite] = useState(null);

  // 📱 PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      alert('To install on mobile, open your browser menu (⋮) and tap "Install app" or "Add to Home screen".');
    }
  };

  // Sync route on browser navigation (Back / Forward button)
  useEffect(() => {
    const handlePopState = () => {
      const p = window.location.pathname.toLowerCase();
      const adminMatch = p === '/admin' || p.startsWith('/admin/') || window.location.hash.toLowerCase() === '#admin';
      setIsAdminRoute(adminMatch);
      if (!adminMatch) {
        const r = parseRoute(p);
        setActiveTab(r.tab);
        setProfileSection(r.profileSection);
        setView('main');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = (tabId, subSection = 'menu') => {
    if (['games', 'friends', 'profile', 'recharge', 'withdraw'].includes(tabId) && !currentUser) {
      handleOpenAuth('login');
      return;
    }
    setView('main');
    setActiveTab(tabId);
    setProfileSection(subSection);

    let nextPath = '/';
    if (tabId === 'games') nextPath = '/games';
    else if (tabId === 'friends') nextPath = '/friends';
    else if (tabId === 'recharge') nextPath = '/recharge';
    else if (tabId === 'withdraw') nextPath = '/withdraw';
    else if (tabId === 'profile') {
      if (subSection === 'myprofile') nextPath = '/profile/myprofile';
      else if (subSection === 'history') nextPath = '/profile/history';
      else nextPath = '/profile';
    }
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  };

  const toggleLanguage = () => {
    const next = lang === 'bn' ? 'en' : 'bn';
    setLang(next);
    localStorage.setItem('ludu_lang', next);
  };

  const handleOpenWallet = (options = {}) => {
    if (!currentUser) {
      handleOpenAuth('login');
      return;
    }
    if (options.tab === 'history') {
      navigateToTab('profile', 'history');
      return;
    }
    const targetTab = options.tab === 'withdraw' ? 'withdraw' : 'deposit';
    if (options.amount) {
      setWalletModalConfig({ isOpen: false, tab: targetTab, amount: String(options.amount) });
    }
    if (view !== 'main') {
      setWalletModalConfig({
        isOpen: true,
        tab: targetTab,
        amount: options.amount ? String(options.amount) : ''
      });
      return;
    }
    navigateToTab(targetTab === 'withdraw' ? 'withdraw' : 'recharge');
  };

  const handleTabChange = (tabId) => {
    navigateToTab(tabId, 'menu');
  };

  const refreshUser = async () => {
    try {
      const res = await apiFetch('/api/auth/me');
      setCurrentUser(res.user);
      localStorage.setItem('ludu_user', JSON.stringify(res.user));
    } catch (err) {
      console.warn('Could not refresh session:', err.message);
      if (err.message && (err.message.includes('User not found') || err.message.includes('Invalid or expired token'))) {
        handleLogout();
      }
    }
  };

  const fetchFriends = async () => {
    try {
      const res = await apiFetch('/api/friends/list');
      setFriends(res.friends || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTournaments = async () => {
    try {
      const res = await apiFetch('/api/tournaments');
      setTournaments(res.tournaments || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchGameConfig = async () => {
    try {
      const res = await apiFetch('/api/casino/config');
      if (res?.gameStatuses) {
        setGameStatuses(res.gameStatuses);
      }
      if (res?.announcement !== undefined) {
        setAnnouncement(res.announcement);
      }
    } catch (err) {
      // keep defaults
    }
  };

  useEffect(() => {
    const onFocus = () => fetchGameConfig();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    const s = getSocket(currentUser?.id);
    setSocket(s);

    if (currentUser?.id) {
      refreshUser();
      fetchFriends();
    }
    fetchTournaments();
    fetchGameConfig();
  }, [currentUser?.id]);

  // Global socket events
  useEffect(() => {
    if (!socket) return;

    const onGameStateSync = (data) => {
      if (data?.state) setGameState(data.state);
    };

    socket.on('online_users_update', ({ onlineCount, onlineUserIds }) => {
      setOnlineCount(onlineCount || 1);
      setOnlineUserIds(onlineUserIds || []);
    });

    socket.on('match_invite_received', (invite) => {
      setIncomingInvite(invite);
    });

    socket.on('match_reconnected', ({ roomId, match, state }) => {
      setCurrentMatch(match);
      setGameState(state);
      setView('game');
    });

    socket.on('match_started', ({ roomId, match, state }) => {
      setCurrentMatch(match);
      setGameState(state);
      setView('game');
      setIncomingInvite(null);
      setMatchConnectedSplash(match);
      refreshUser();
      setTimeout(() => setMatchConnectedSplash(null), 2600);
    });

    socket.on('ludo_dice_rolled', onGameStateSync);
    socket.on('ludo_token_moved', onGameStateSync);
    socket.on('chess_moved', onGameStateSync);
    socket.on('carrom_struck', onGameStateSync);
    socket.on('turn_timeout', onGameStateSync);
    socket.on('game_over', onGameStateSync);

    socket.on('game_settled', () => {
      refreshUser();
    });

    return () => {
      socket.off('online_users_update');
      socket.off('match_invite_received');
      socket.off('match_reconnected');
      socket.off('match_started');
      socket.off('ludo_dice_rolled', onGameStateSync);
      socket.off('ludo_token_moved', onGameStateSync);
      socket.off('chess_moved', onGameStateSync);
      socket.off('carrom_struck', onGameStateSync);
      socket.off('turn_timeout', onGameStateSync);
      socket.off('game_over', onGameStateSync);
      socket.off('game_settled');
    };
  }, [socket]);

  const handleLogout = () => {
    setAuthToken(null);
    localStorage.removeItem('ludu_user');
    setCurrentUser(null);
    setActiveTab('home');
    setView('main');
    setCurrentMatch(null);
    setGameState(null);
  };

  const handleMatchStarted = (match, state) => {
    setCurrentMatch(match);
    setGameState(state);
    setView('game');
    setMatchConnectedSplash(match);
    setTimeout(() => setMatchConnectedSplash(null), 2600);
  };

  const handleLeaveGame = () => {
    setView('main');
    setActiveTab('home');
    setCurrentMatch(null);
    setGameState(null);
    refreshUser();
  };

  const handleAcceptInvite = (invite) => {
    socket.emit('accept_match_invite', {
      fromUserId: invite.fromUser.id,
      toUserId: currentUser.id,
      gameType: invite.gameType,
      mode: invite.mode,
      stake: invite.stake
    });
    setIncomingInvite(null);
  };

  const handleDeclineInvite = (invite) => {
    socket.emit('decline_match_invite', {
      fromUserId: invite.fromUser.id,
      toUserId: currentUser.id
    });
    setIncomingInvite(null);
  };

  const handleInviteFriendToMatch = (friend) => {
    if (!currentUser) return handleOpenAuth('login');
    socket.emit('invite_friend_to_match', {
      fromUserId: currentUser.id,
      toUserId: friend.id,
      gameType: 'ludo',
      mode: '1v1',
      stake: 50
    });
    alert(`Challenge sent to ${friend.username} for 50 BDT! Waiting for them to accept...`);
  };

  const handleJoinByCodeFromHome = (code) => {
    if (!currentUser) return handleOpenAuth('login');
    setSelectedGameForLobby('ludo');
    setActiveTab('games');
    if (socket) {
      socket.emit('join_room_by_code', {
        userId: currentUser.id,
        roomCode: code
      });
    }
  };

  // ========================================================
  // 💳 Dedicated /pay New-Tab Payment Gateway Page
  // ========================================================
  if (isPayRoute) {
    const params = new URLSearchParams(window.location.search);
    const payMethod = params.get('method') || 'bKash';
    const payAmount = params.get('amount') || '500';
    return (
      <div className="min-h-screen bg-[#eef3f9] px-3 py-6 flex items-center justify-center">
        <WalletModal
          isOpen={true}
          asPage={true}
          standaloneGateway={true}
          user={currentUser}
          initialTab="deposit"
          initialStep="number"
          initialMethod={payMethod}
          defaultAmount={payAmount}
          onBalanceUpdate={refreshUser}
        />
      </div>
    );
  }

  // ========================================================
  // 🔒 Dedicated Secret /admin System (domain/admin)
  // ========================================================
  if (isAdminRoute) {
    if (currentUser && currentUser.isAdmin) {
      return (
        <SuperAdminApp
          onBack={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
          }}
        />
      );
    } else {
      return (
        <AdminGatewayLogin
          onAdminLoginSuccess={(adminUser) => {
            setCurrentUser(adminUser);
            refreshUser();
          }}
          onReturnToSite={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
          }}
        />
      );
    }
  }

  // ========================================================
  // 🎮 Main Public Gaming Portal (Zero Admin traces visible)
  // ========================================================
  return (
    <div className="min-h-screen bg-[#0a0b0f] text-slate-100 flex flex-col font-sans selection:bg-[#f6c98e] selection:text-slate-950">
      {(siteLoading || gameLoadingLabel) && (
        <BrandLoadingOverlay label={gameLoadingLabel || 'Welcome to bd999.live'} />
      )}
      {/* Top Clean Navbar (No Admin Button) */}
      <Navbar
        currentUser={currentUser}
        onlineCount={onlineCount}
        onOpenAuth={handleOpenAuth}
        onOpenWallet={handleOpenWallet}
        onOpenProfile={() => {
          navigateToTab('profile', 'menu');
        }}
        onOpenFriends={() => { 
          navigateToTab('friends');
        }}
        onOpenLeaderboard={() => { setView('main'); setActiveTab('rank'); }}
        onOpenTournaments={() => setTournamentsModalOpen(true)}
        onOpenDisputes={() => setDisputesModalOpen(true)}
        onLogout={handleLogout}
        onInstallPwa={handleInstallPwa}
      />

      {/* Main Content View Switcher */}
      <main className="flex-1 pt-3">
        {/* 1. Live Match Screen */}
        {view === 'game' && currentMatch && (
          <>
            {currentMatch.gameType === 'ludo' && (
              <LudoGameView
                match={currentMatch}
                gameState={gameState}
                currentUser={currentUser}
                socket={socket}
                onLeave={requestExitGame}
              />
            )}
            {currentMatch.gameType === 'chess' && (
              <ChessGameView
                match={currentMatch}
                gameState={gameState}
                currentUser={currentUser}
                socket={socket}
                onLeave={requestExitGame}
              />
            )}
            {currentMatch.gameType === 'carrom' && (
              <CarromGameView
                match={currentMatch}
                gameState={gameState}
                currentUser={currentUser}
                socket={socket}
                onLeave={requestExitGame}
              />
            )}
          </>
        )}

        {/* 2. Practice Mode vs AI Bot */}
        {view === 'practice' && (
          <PracticeModeView
            currentUser={currentUser}
            onLeave={requestExitGame}
          />
        )}

        {/* 2b. Super Ace Instant Slot Game */}
        {view === 'super_ace' && currentUser && (
          <SuperAceView
            currentUser={currentUser}
            onLeave={requestExitGame}
            onBalanceChange={refreshUser}
            onOpenWallet={handleOpenWallet}
          />
        )}

        {/* 2c. Aviator Live Crash Game */}
        {view === 'aviator' && currentUser && (
          <AviatorGameView
            currentUser={currentUser}
            socket={socket}
            onLeave={requestExitGame}
            onBalanceChange={refreshUser}
            onOpenWallet={handleOpenWallet}
          />
        )}

        {/* 2d. Crazy 777 Slot */}
        {view === 'crazy777' && currentUser && (
          <Crazy777View
            currentUser={currentUser}
            onLeave={requestExitGame}
            onBalanceChange={refreshUser}
            onOpenWallet={handleOpenWallet}
          />
        )}

        {/* 2e. Fortune Gems 500 */}
        {view === 'fortune_gems' && currentUser && (
          <FortuneGemsView
            currentUser={currentUser}
            onLeave={requestExitGame}
            onBalanceChange={refreshUser}
            onOpenWallet={handleOpenWallet}
          />
        )}

        {/* 2f. JetX Crash */}
        {view === 'jetx' && currentUser && (
          <JetXView
            currentUser={currentUser}
            socket={socket}
            onLeave={requestExitGame}
            onBalanceChange={refreshUser}
            onOpenWallet={handleOpenWallet}
          />
        )}

        {/* 2g. Money Coming */}
        {view === 'money_coming' && currentUser && (
          <MoneyComingView
            currentUser={currentUser}
            onLeave={requestExitGame}
            onBalanceChange={refreshUser}
            onOpenWallet={handleOpenWallet}
          />
        )}

        {/* 3. Main Mobile Views (Driven by Bottom Navigation) */}
        {view === 'main' && (
          <>
            {/* TAB: HOME */}
            {activeTab === 'home' && (
              <HomeDashboard
                currentUser={currentUser}
                friends={friends}
                onlineUserIds={onlineUserIds}
                tournaments={tournaments}
                gameStatuses={gameStatuses}
                announcement={announcement}
                lang={lang}
                onSelectGame={(gameId) => {
                  const status = gameStatuses?.[gameId] || 'on';
                  if (status === 'off') {
                    alert('This game is currently disabled by Admin.');
                    return;
                  }
                  if (status === 'maintenance') {
                    alert('This game is currently under maintenance. Please try again later.');
                    return;
                  }
                  if (!currentUser) {
                    handleOpenAuth('login');
                    return;
                  }
                  if (['super_ace', 'aviator', 'crazy777', 'fortune_gems', 'jetx', 'money_coming'].includes(gameId)) {
                    const labels = {
                      super_ace: 'Loading SuperAce...',
                      aviator: 'Loading Aviator...',
                      crazy777: 'Loading Crazy 777...',
                      fortune_gems: 'Loading Fortune Gems 500...',
                      jetx: 'Loading JetX...',
                      money_coming: 'Loading Money Coming...'
                    };
                    launchViewWithLoader(gameId, labels[gameId] || 'Loading Game...');
                    return;
                  }
                  setSelectedGameForLobby(gameId);
                  setActiveTab('games');
                }}
                onOpenWallet={handleOpenWallet}
                onOpenAuth={handleOpenAuth}
                onOpenTournaments={() => setTournamentsModalOpen(true)}
                onSelectTab={handleTabChange}
                onInviteFriend={handleInviteFriendToMatch}
                onStartPractice={() => launchViewWithLoader('practice', 'Loading Practice Arena...')}
                onJoinRoomCode={handleJoinByCodeFromHome}
                onOpenDailyWheel={() => setDailyWheelOpen(true)}
              />
            )}

            {/* TAB: GAMES (Matchmaking, 1v1, 2v2, Custom Rooms) */}
            {activeTab === 'games' && (
              <div className="pb-24">
                <GameLobby
                  currentUser={currentUser}
                  socket={socket}
                  initialGame={selectedGameForLobby}
                  gameStatuses={gameStatuses}
                  onMatchStarted={handleMatchStarted}
                  onOpenWallet={handleOpenWallet}
                  onOpenAuth={handleOpenAuth}
                  onLaunchInstantGame={(gameId) => launchViewWithLoader(gameId, gameId === 'super_ace' ? 'Loading SuperAce...' : 'Loading Aviator...')}
                />
              </div>
            )}

            {/* TAB: FRIENDS */}
            {activeTab === 'friends' && currentUser && (
              <FriendsModal
                isOpen={true}
                onClose={() => navigateToTab('home')}
                currentUser={currentUser}
                onlineUserIds={onlineUserIds}
                socket={socket}
                onInviteFriend={handleInviteFriendToMatch}
              />
            )}

            {/* TAB: RECHARGE PAGE (/recharge) */}
            {activeTab === 'recharge' && currentUser && (
              <WalletModal
                asPage={true}
                isOpen={true}
                initialTab="deposit"
                defaultAmount={walletModalConfig.amount}
                user={currentUser}
                onBalanceUpdate={refreshUser}
                onClose={() => navigateToTab('home')}
              />
            )}

            {/* TAB: WITHDRAW PAGE (/withdraw) */}
            {activeTab === 'withdraw' && currentUser && (
              <WalletModal
                asPage={true}
                isOpen={true}
                initialTab="withdraw"
                user={currentUser}
                onBalanceUpdate={refreshUser}
                onClose={() => navigateToTab('profile', 'menu')}
              />
            )}

            {/* TAB: PROFILE (/profile, /profile/myprofile, /profile/history) */}
            {activeTab === 'profile' && currentUser && (
              <PlayerProfileExpanded
                user={currentUser}
                initialSection={profileSection}
                onSectionChange={(sec) => navigateToTab('profile', sec)}
                onBack={() => navigateToTab('home')}
                onLogout={handleLogout}
                onUserUpdate={refreshUser}
                onOpenWallet={handleOpenWallet}
                onOpenDisputes={() => setDisputesModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Touch-Friendly Mobile Bottom Navigation (Visible in main view) */}
      {view === 'main' && (
        <MobileBottomNav
          currentTab={activeTab}
          onChangeTab={handleTabChange}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          lang={lang}
        />
      )}

      {/* Real-time Match Invite Challenge Popup Modal */}
      <InvitePopupModal
        invite={incomingInvite}
        onAccept={handleAcceptInvite}
        onDecline={handleDeclineInvite}
      />

      {/* 🎧 24/7 Smart AI Live Support Assistant (Matching 3rd Image) */}
      {view === 'main' && (
        <FloatingAiChat
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
        />
      )}

      {/* Cashier & Wallet Modal */}
      <WalletModal
        isOpen={walletModalConfig.isOpen}
        onClose={() => setWalletModalConfig(prev => ({ ...prev, isOpen: false }))}
        user={currentUser}
        initialTab={walletModalConfig.tab}
        defaultAmount={walletModalConfig.amount}
        onBalanceUpdate={refreshUser}
      />

      {/* Login & Register Modal */}
      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={() => setAuthModal(prev => ({ ...prev, isOpen: false }))}
        onAuthSuccess={(user, isNew) => {
          setCurrentUser(user);
          refreshUser();
          if (isNew) {
            setWelcomeBonusUser(user);
            sound.playWin();
            try {
              confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
            } catch (e) {}
          }
        }}
      />

      {/* 50 BDT Free Welcome Reward Popup Modal */}
      {welcomeBonusUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl relative">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center mx-auto mb-3 shadow-xl glow-gold text-3xl">
              🎁
            </div>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-xs mb-2">
              Welcome Bonus Credited
            </span>
            <h3 className="text-xl font-black text-white leading-tight">
              Congratulations, {welcomeBonusUser.username}!
            </h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              You have received <span className="text-emerald-400 font-black text-base">50 BDT Free Bonus</span> for creating your new account!
            </p>
            <div className="mt-4 p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
              Use this balance to join Ludo, Chess, or Carrom matches starting at 50 BDT entry fee.
            </div>
            <button
              onClick={() => {
                setWelcomeBonusUser(null);
                setActiveTab('games');
              }}
              className="w-full mt-5 py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-sm rounded-2xl shadow-xl glow-gold transition cursor-pointer"
            >
              Play Now (Start with 50 BDT) →
            </button>
          </div>
        </div>
      )}

      {/* Tournaments Modal */}
      <TournamentsModal
        isOpen={tournamentsModalOpen}
        onClose={() => setTournamentsModalOpen(false)}
        currentUser={currentUser}
        onJoined={refreshUser}
      />

      {/* Disputes & Support Modal */}
      <DisputesModal
        isOpen={disputesModalOpen}
        onClose={() => setDisputesModalOpen(false)}
        currentUser={currentUser}
      />

      {/* Daily Lucky Wheel Popup (Once per day for all users, lands on 20 BDT) */}
      <DailyLuckyWheelModal
        isOpen={dailyWheelOpen}
        onClose={() => {
          setDailyWheelOpen(false);
          setDailyWheelDismissed(true);
        }}
        onClaimed={refreshUser}
      />

      {/* Match Connected VS Splash Overlay */}
      {matchConnectedSplash && (
        <div
          onClick={() => setMatchConnectedSplash(null)}
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md cursor-pointer"
        >
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#131b2e] to-[#080c16] border-2 border-amber-400/70 p-6 text-center shadow-[0_0_50px_rgba(245,158,11,0.35)] space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
              Match Connected!
            </span>
            <div className="flex items-center justify-center gap-4">
              {(() => {
                const me = matchConnectedSplash.players?.find(p => p.userId === currentUser?.id) || matchConnectedSplash.players?.[0];
                const opp = matchConnectedSplash.players?.find(p => p.userId !== currentUser?.id) || matchConnectedSplash.players?.[1];
                return (
                  <>
                    <div className="flex flex-col items-center gap-1.5 flex-1">
                      <img
                        src={me?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${me?.username}`}
                        alt={me?.username}
                        className="w-14 h-14 rounded-2xl border-2 border-emerald-400 bg-slate-900"
                      />
                      <span className="text-xs font-black text-white truncate max-w-[100px]">{me?.username || 'You'}</span>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-black text-sm flex items-center justify-center shadow-lg shrink-0">
                      VS
                    </div>
                    <div className="flex flex-col items-center gap-1.5 flex-1">
                      <img
                        src={opp?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${opp?.username}`}
                        alt={opp?.username}
                        className="w-14 h-14 rounded-2xl border-2 border-rose-400 bg-slate-900"
                      />
                      <span className="text-xs font-black text-amber-300 truncate max-w-[100px]">{opp?.username || 'Opponent'}</span>
                    </div>
                  </>
                );
              })()}
            </div>
            <p className="text-xs text-slate-300 font-semibold">
              Connected to <strong className="text-amber-300">{matchConnectedSplash.players?.find(p => p.userId !== currentUser?.id)?.username || 'Opponent'}</strong> • {(matchConnectedSplash.gameType || '').toUpperCase()} ({matchConnectedSplash.stake} BDT)
            </p>
          </div>
        </div>
      )}

      {/* Global Game Exit Confirmation Modal (Top: No, Continue | Bottom: Yes) */}
      {exitConfirmOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-xs rounded-3xl bg-slate-900 border border-slate-700 p-6 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-2xl">
              🚪
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Really want to exit?</h3>
              <p className="text-xs text-slate-400 mt-1">
                Do you want to leave this game and return to the lobby?
              </p>
            </div>
            <div className="space-y-2.5 pt-1">
              <button
                onClick={() => setExitConfirmOpen(false)}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-sm shadow-lg cursor-pointer"
              >
                No, Continue
              </button>
              <button
                onClick={confirmExitGame}
                className="w-full py-3 rounded-2xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 font-black text-sm cursor-pointer"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}