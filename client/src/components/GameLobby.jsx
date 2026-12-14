import React, { useState, useEffect } from 'react';
import {
  Plus, Key, Zap, RefreshCw, Share2, Check,
  Wallet, ArrowDownRight, AlertCircle,
  Gamepad2, Crown, Target, Coins
} from 'lucide-react';

const BOARD_LOGOS = {
  ludo: '/games/ludo.png',
  chess: '/games/chess.jpg',
  carrom: '/games/carrom.png'
};

const GAMES = [
  {
    id: 'ludo',
    name: 'Ludo Pro',
    icon: Gamepad2,
    desc: '1v1 & 4-Player classic board with safe spots and captures.',
    modes: ['1v1', '4player'],
    badge: 'POPULAR'
  },
  {
    id: 'chess',
    name: 'Chess Master',
    icon: Crown,
    desc: '1v1 tactical chess. Win by checkmate or timeout.',
    modes: ['1v1'],
    badge: 'STRATEGY'
  },
  {
    id: 'carrom',
    name: 'Carrom Clash',
    icon: Target,
    desc: 'Pocket your coins with precision and cover the Red Queen.',
    modes: ['1v1'],
    badge: 'CLASSIC'
  }
];

const STAKES = [50, 100, 200, 500, 1000, 2000];

export default function GameLobby({
  currentUser,
  socket,
  initialGame = 'ludo',
  gameStatuses = { ludo: 'on', chess: 'on', carrom: 'on', super_ace: 'on', aviator: 'on' },
  onMatchStarted,
  onOpenWallet,
  onOpenAuth,
  onLaunchInstantGame
}) {
  const [selectedGame, setSelectedGame] = useState(initialGame || 'ludo');
  const [selectedMode, setSelectedMode] = useState('1v1');
  const [selectedStake, setSelectedStake] = useState(50);
  const [inQueue, setInQueue] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [createdRoom, setCreatedRoom] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState('');

  const [showInsufficientModal, setShowInsufficientModal] = useState(false);
  const [rechargeShortage, setRechargeShortage] = useState(0);

  useEffect(() => {
    if (initialGame) {
      setSelectedGame(initialGame);
      if (initialGame !== 'ludo') setSelectedMode('1v1');
    }
  }, [initialGame]);

  useEffect(() => {
    if (!socket) return;

    const onQueueWaiting = () => setInQueue(true);
    const onQueueLeft = () => setInQueue(false);
    const onRoomCreated = ({ roomId, roomCode, match }) => {
      setCreatedRoom({ roomId, roomCode, match });
    };
    const onRoomJoined = () => setError('');
    const onPlayerJoined = ({ match }) => {
      setCreatedRoom(prev => (prev && prev.match.id === match.id ? { ...prev, match } : prev));
    };
    const handleMatchStart = ({ match, state }) => {
      setInQueue(false);
      setCreatedRoom(null);
      if (onMatchStarted) onMatchStarted(match, state);
    };
    const onError = (err) => {
      setError(typeof err === 'string' ? err : err.message);
      setInQueue(false);
    };

    socket.on('queue_waiting', onQueueWaiting);
    socket.on('queue_left', onQueueLeft);
    socket.on('room_created', onRoomCreated);
    socket.on('room_joined', onRoomJoined);
    socket.on('player_joined', onPlayerJoined);
    socket.on('match_started', handleMatchStart);
    socket.on('error', onError);

    return () => {
      socket.off('queue_waiting', onQueueWaiting);
      socket.off('queue_left', onQueueLeft);
      socket.off('room_created', onRoomCreated);
      socket.off('room_joined', onRoomJoined);
      socket.off('player_joined', onPlayerJoined);
      socket.off('match_started', handleMatchStart);
      socket.off('error', onError);
    };
  }, [socket, onMatchStarted]);

  const playersCount = (selectedGame === 'ludo' && selectedMode === '4player') ? 4 : 2;
  const totalPool = selectedStake * playersCount;
  const commission = (totalPool * 0.05).toFixed(2);
  const winnerPayout = (totalPool * 0.95).toFixed(2);

  const checkGameAvailability = (gameId) => {
    const st = gameStatuses?.[gameId] || 'on';
    if (st === 'off') {
      setError('This game is currently disabled by Admin.');
      return false;
    }
    if (st === 'maintenance') {
      setError('This game is currently under maintenance. Please try again later.');
      return false;
    }
    return true;
  };

  const checkBalanceOrPrompt = () => {
    if (!checkGameAvailability(selectedGame)) return false;
    if (!currentUser) {
      onOpenAuth();
      return false;
    }
    const bal = currentUser.balance || 0;
    if (bal < selectedStake) {
      setRechargeShortage(selectedStake - bal);
      setShowInsufficientModal(true);
      return false;
    }
    return true;
  };

  const handleJoinQueue = () => {
    if (!checkBalanceOrPrompt()) return;
    setError('');
    socket.emit('join_queue', {
      userId: currentUser.id,
      gameType: selectedGame,
      mode: selectedMode,
      stake: selectedStake
    });
  };

  const handleLeaveQueue = () => {
    if (!currentUser) return;
    socket.emit('leave_queue', { userId: currentUser.id });
    setInQueue(false);
  };

  const handleCreateRoom = (isPrivate = true) => {
    if (!checkBalanceOrPrompt()) return;
    setError('');
    socket.emit('create_room', {
      userId: currentUser.id,
      gameType: selectedGame,
      mode: selectedMode,
      stake: selectedStake,
      isPrivate
    });
  };

  const handleJoinByCode = (e) => {
    e?.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    if (!roomCodeInput.trim()) return;
    setError('');
    socket.emit('join_room_by_code', {
      userId: currentUser.id,
      roomCode: roomCodeInput.trim().toUpperCase()
    });
  };

  const copyRoomLink = () => {
    if (!createdRoom) return;
    const link = `${window.location.origin}?room=${createdRoom.roomCode}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const currentBal = currentUser?.balance || 0;
  const visibleBoardGames = GAMES.filter(g => (gameStatuses?.[g.id] || 'on') !== 'off');
  const showSuperAce = (gameStatuses?.super_ace || 'on') !== 'off';
  const showAviator = (gameStatuses?.aviator || 'on') !== 'off';

  return (
    <div className="max-w-md mx-auto px-4 pb-28 space-y-4">
      {/* Top Wallet & Deposit Bar */}
      <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
              Your Balance
            </span>
            <span className="text-base font-black text-emerald-400 font-mono leading-none">
              {currentBal.toFixed(2)} BDT
            </span>
          </div>
        </div>

        <button
          onClick={() => onOpenWallet ? onOpenWallet({ tab: 'deposit', amount: selectedStake }) : null}
          className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition cursor-pointer"
        >
          <ArrowDownRight className="w-4 h-4 stroke-[2.5]" />
          Deposit
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button onClick={() => setError('')} className="font-bold underline text-[11px] cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* 0. Instant Casino Games */}
      {onLaunchInstantGame && (showSuperAce || showAviator) && (
        <div>
          <label className="text-xs font-bold text-amber-400 uppercase tracking-wider block mb-2 px-1">
            ⚡ Instant Games (Fast Spin &amp; Crash):
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {showSuperAce && (
              <button
                onClick={() => {
                  if (!checkGameAvailability('super_ace')) return;
                  if (!currentUser) return onOpenAuth('login');
                  onLaunchInstantGame('super_ace');
                }}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#1b2e16] to-slate-900 border border-amber-500/40 hover:border-amber-400 text-left flex items-center gap-2.5 transition cursor-pointer shadow-lg"
              >
                <span className="text-2xl">👑</span>
                <div>
                  <span className="text-xs font-black text-white block">Super Ace</span>
                  <span className="text-[10px] text-amber-400 font-medium">
                    {gameStatuses?.super_ace === 'maintenance' ? 'MAINTENANCE' : '5 – 1,000 BDT'}
                  </span>
                </div>
              </button>
            )}

            {showAviator && (
              <button
                onClick={() => {
                  if (!checkGameAvailability('aviator')) return;
                  if (!currentUser) return onOpenAuth('login');
                  onLaunchInstantGame('aviator');
                }}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#2a121c] to-slate-900 border border-rose-500/40 hover:border-rose-400 text-left flex items-center gap-2.5 transition cursor-pointer shadow-lg"
              >
                <span className="text-2xl">✈️</span>
                <div>
                  <span className="text-xs font-black text-white block">Aviator</span>
                  <span className="text-[10px] text-rose-400 font-medium">
                    {gameStatuses?.aviator === 'maintenance' ? 'MAINTENANCE' : 'Live Multiplier'}
                  </span>
                </div>
              </button>
            )}

            {(gameStatuses?.crazy777 || 'on') !== 'off' && (
              <button
                onClick={() => {
                  if (!checkGameAvailability('crazy777')) return;
                  if (!currentUser) return onOpenAuth('login');
                  onLaunchInstantGame('crazy777');
                }}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#3b0a14] to-slate-900 border border-red-500/40 hover:border-red-400 text-left flex items-center gap-2.5 transition cursor-pointer shadow-lg"
              >
                <span className="text-2xl">🎰</span>
                <div>
                  <span className="text-xs font-black text-white block">Crazy 777</span>
                  <span className="text-[10px] text-yellow-400 font-medium">
                    {gameStatuses?.crazy777 === 'maintenance' ? 'MAINTENANCE' : '3 – 500 BDT'}
                  </span>
                </div>
              </button>
            )}

            {(gameStatuses?.fortune_gems || 'on') !== 'off' && (
              <button
                onClick={() => {
                  if (!checkGameAvailability('fortune_gems')) return;
                  if (!currentUser) return onOpenAuth('login');
                  onLaunchInstantGame('fortune_gems');
                }}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#3b230a] to-slate-900 border border-amber-500/40 hover:border-amber-400 text-left flex items-center gap-2.5 transition cursor-pointer shadow-lg"
              >
                <span className="text-2xl">💎</span>
                <div>
                  <span className="text-xs font-black text-white block">Fortune Gems</span>
                  <span className="text-[10px] text-amber-300 font-medium">
                    {gameStatuses?.fortune_gems === 'maintenance' ? 'MAINTENANCE' : 'Up to 500x'}
                  </span>
                </div>
              </button>
            )}

            {(gameStatuses?.jetx || 'on') !== 'off' && (
              <button
                onClick={() => {
                  if (!checkGameAvailability('jetx')) return;
                  if (!currentUser) return onOpenAuth('login');
                  onLaunchInstantGame('jetx');
                }}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#1e1b4b] to-slate-900 border border-yellow-500/40 hover:border-yellow-400 text-left flex items-center gap-2.5 transition cursor-pointer shadow-lg"
              >
                <span className="text-2xl">🚀</span>
                <div>
                  <span className="text-xs font-black text-white block">JetX</span>
                  <span className="text-[10px] text-yellow-300 font-medium">
                    {gameStatuses?.jetx === 'maintenance' ? 'MAINTENANCE' : 'Crash Jet'}
                  </span>
                </div>
              </button>
            )}

            {(gameStatuses?.money_coming || 'on') !== 'off' && (
              <button
                onClick={() => {
                  if (!checkGameAvailability('money_coming')) return;
                  if (!currentUser) return onOpenAuth('login');
                  onLaunchInstantGame('money_coming');
                }}
                className="p-3 rounded-2xl bg-gradient-to-br from-[#4a0b06] to-slate-900 border border-emerald-500/40 hover:border-emerald-400 text-left flex items-center gap-2.5 transition cursor-pointer shadow-lg"
              >
                <span className="text-2xl">💵</span>
                <div>
                  <span className="text-xs font-black text-white block">Money Coming</span>
                  <span className="text-[10px] text-emerald-300 font-medium">
                    {gameStatuses?.money_coming === 'maintenance' ? 'MAINTENANCE' : 'Lucky Wheel'}
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. Game Selector Pills */}
      <div>
        <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 px-1">
          1. Select Board Game:
        </label>
        <div className="grid grid-cols-3 gap-2">
          {visibleBoardGames.map(g => {
            const isSelected = selectedGame === g.id;
            const isMaint = gameStatuses?.[g.id] === 'maintenance';
            const IconComp = g.icon;
            return (
              <button
                key={g.id}
                onClick={() => {
                  setSelectedGame(g.id);
                  if (g.modes.length === 1) setSelectedMode(g.modes[0]);
                }}
                className={`py-3 px-2 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/30 shadow-lg'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                }`}
              >
                <img
                  src={BOARD_LOGOS[g.id]}
                  alt={g.name}
                  className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/10"
                />
                <span className="text-xs font-black truncate w-full">{g.name}</span>
                <span className={`text-[9px] font-bold ${isMaint ? 'text-rose-400' : 'text-amber-400'}`}>
                  {isMaint ? 'MAINT.' : g.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Mode Selector (1v1 vs 4-Player for Ludo) */}
      {selectedGame === 'ludo' && (
        <div>
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 px-1">
            2. Select Player Mode:
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setSelectedMode('1v1')}
              className={`p-3 rounded-2xl border text-center transition cursor-pointer ${
                selectedMode === '1v1'
                  ? 'border-amber-400 bg-amber-500/15 text-white font-bold ring-2 ring-amber-400/30'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400'
              }`}
            >
              <div className="text-sm font-black text-white">1 vs 1 Duel</div>
              <span className="text-[10px] text-slate-400">2 Players Head-to-Head</span>
            </button>
            <button
              onClick={() => setSelectedMode('4player')}
              className={`p-3 rounded-2xl border text-center transition cursor-pointer ${
                selectedMode === '4player'
                  ? 'border-amber-400 bg-amber-500/15 text-white font-bold ring-2 ring-amber-400/30'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400'
              }`}
            >
              <div className="text-sm font-black text-white">4-Player Classic</div>
              <span className="text-[10px] text-slate-400">4 Players / 2v2 Arena</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Stake Selector & 5% Payout Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4.5 shadow-xl space-y-3.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            3. Select Entry Stake:
          </label>
          <span className="text-[10px] text-amber-400 font-bold">5% Escrow Fee</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {STAKES.map(stake => (
            <button
              key={stake}
              onClick={() => setSelectedStake(stake)}
              className={`py-2.5 rounded-2xl border font-mono font-bold text-xs transition cursor-pointer ${
                selectedStake === stake
                  ? 'border-amber-400 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md font-black scale-105'
                  : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
              }`}
            >
              {stake}
            </button>
          ))}
        </div>

        <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-400 text-[10px] block">Total Prize Pool</span>
            <span className="font-mono text-sm font-bold text-white">{totalPool} BDT</span>
          </div>
          <div className="border-l border-slate-800 pl-3">
            <span className="text-slate-400 text-[10px] block">5% Platform Fee</span>
            <span className="font-mono text-sm font-bold text-rose-400">-{commission} BDT</span>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-right">
            <span className="text-emerald-400 font-bold text-[10px] block">Winner Gets (95%)</span>
            <span className="text-sm font-black text-emerald-400 font-mono">+{winnerPayout} BDT</span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          {inQueue ? (
            <button
              onClick={handleLeaveQueue}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-sm rounded-2xl transition animate-pulse flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-5 h-5 animate-spin" /> Finding Opponent... Cancel
            </button>
          ) : (
            <button
              onClick={handleJoinQueue}
              className="w-full py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-base rounded-2xl shadow-xl glow-gold transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <Zap className="w-5 h-5 fill-current" /> Play Quick Match — {selectedStake} BDT
            </button>
          )}

          <button
            onClick={() => handleCreateRoom(true)}
            className="w-full py-3 bg-slate-800/80 hover:bg-slate-700 text-white font-bold text-xs rounded-2xl border border-slate-700 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" /> Create Private Room for Friends
          </button>
        </div>
      </div>

      {/* 4. Join Friend's Room with Code */}
      <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-2">
        <span className="text-xs font-bold text-white flex items-center gap-1.5">
          <Key className="w-4 h-4 text-amber-400" /> Join Friend's Room with Code
        </span>

        <form onSubmit={handleJoinByCode} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Enter code (e.g. 9X2AB4)"
            maxLength={6}
            value={roomCodeInput}
            onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono uppercase tracking-widest focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition cursor-pointer shadow-md"
          >
            Join
          </button>
        </form>
      </div>

      {/* Insufficient Balance Prompt Modal */}
      {showInsufficientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-lg">
              <Coins className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-black text-white">Insufficient Balance</h3>
              <p className="text-xs text-slate-400 mt-1">
                You need at least {selectedStake} BDT to join this match.
              </p>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 text-xs space-y-1.5 text-left">
              <div className="flex justify-between text-slate-400">
                <span>Match Entry Fee:</span>
                <strong className="text-white font-mono">{selectedStake} BDT</strong>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Your Balance:</span>
                <strong className="text-amber-400 font-mono">{currentBal.toFixed(2)} BDT</strong>
              </div>
              <div className="border-t border-slate-800 pt-1.5 flex justify-between font-bold">
                <span className="text-rose-400">Shortage:</span>
                <strong className="text-rose-400 font-mono">+{rechargeShortage.toFixed(2)} BDT</strong>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setShowInsufficientModal(false);
                  onOpenWallet({ tab: 'deposit', amount: selectedStake });
                }}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ArrowDownRight className="w-4 h-4 stroke-[2.5]" />
                Deposit Now ({selectedStake} BDT)
              </button>

              <button
                onClick={() => setShowInsufficientModal(false)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Waiting Room Popup */}
      {createdRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto mb-3">
              <Gamepad2 className="w-7 h-7" />
            </div>

            <h2 className="text-lg font-black text-white mb-1">Private Room Created</h2>
            <p className="text-xs text-slate-400 mb-4">
              Share this code with your friend. The match starts automatically as soon as they join!
            </p>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 mb-4">
              <span className="text-[10px] text-slate-500 block uppercase font-bold mb-1">Room Code</span>
              <span className="text-3xl font-black font-mono text-amber-400 tracking-widest">
                {createdRoom.roomCode}
              </span>
            </div>

            <div className="flex gap-2 mb-4">
              <button
                onClick={copyRoomLink}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-amber-400" />}
                {copiedLink ? 'Link Copied!' : 'Copy Invite Link'}
              </button>
            </div>

            <button
              onClick={() => setCreatedRoom(null)}
              className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-400 text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancel Room
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
