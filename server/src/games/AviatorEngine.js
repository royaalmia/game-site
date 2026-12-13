const db = require('../db');

const BOT_NAMES = [
  'Rahim_BD', 'Sadia99', 'Shakib_75', 'NabilPro', 'Tania_X',
  'Arif_007', 'Mehedi_K', 'Nusrat_J', 'Tamim_10', 'Farhan_BD',
  'Rifat_99', 'Mim_Queen', 'Sajid_X', 'Sumon_Pro', 'Joya_Star'
];

class AviatorEngine {
  constructor(io, options = {}) {
    this.io = io;
    this.eventPrefix = options.eventPrefix || 'aviator';
    this.gameKey = options.gameKey || 'aviator';
    this.winPercentKey = options.winPercentKey || 'aviatorWinPercent';
    this.gameLabel = options.gameLabel || 'Aviator';
    this.phase = 'waiting'; // 'waiting' | 'flying' | 'crashed'
    this.multiplier = 1.00;
    this.crashPoint = 2.00;
    this.waitTimeLeft = 5;
    this.flightStartTime = 0;
    this.history = [1.20, 1.15, 1.96, 2.20, 1.25, 1.05, 4.74, 11.59, 1.48, 3.12, 1.85, 6.40];
    this.activeBets = []; // Real user bets: { id, userId, username, slot, amount, autoCashout, cashedOut, cashoutMultiplier, winAmount }
    this.crowdBets = [];  // Simulated crowd bets for live atmosphere
    this.roundId = 1001;
    this.tickTimer = null;
    this.waitTimer = null;
  }

  start() {
    this.startWaitingPhase();
  }

  generateCrowdBets() {
    const count = 10 + Math.floor(Math.random() * 8);
    const bets = [];
    const stakes = [20, 50, 100, 200, 500, 1000];
    for (let i = 0; i < count; i++) {
      const name = BOT_NAMES[i % BOT_NAMES.length];
      const amount = stakes[Math.floor(Math.random() * stakes.length)];
      const targetMult = +(1.15 + Math.random() * 3.8).toFixed(2);
      bets.push({
        id: `crowd-${this.roundId}-${i}`,
        username: name,
        amount,
        targetMult,
        cashedOut: false,
        cashoutMultiplier: null,
        winAmount: 0,
        isCrowd: true
      });
    }
    return bets;
  }

  startWaitingPhase() {
    this.phase = 'waiting';
    this.multiplier = 1.00;
    this.waitTimeLeft = 5;
    this.activeBets = [];
    this.crowdBets = this.generateCrowdBets();
    this.roundId++;

    this.broadcastState();

    if (this.waitTimer) clearInterval(this.waitTimer);
    this.waitTimer = setInterval(() => {
      this.waitTimeLeft -= 1;
      if (this.waitTimeLeft <= 0) {
        clearInterval(this.waitTimer);
        this.startFlyingPhase();
      } else {
        this.io.emit(`${this.eventPrefix}_wait`, { waitTimeLeft: this.waitTimeLeft, roundId: this.roundId });
      }
    }, 1000);
  }

  computeRoundCrashPoint() {
    const settings = db.getSettings();
    const winPercent = settings.casinoRtp?.[this.winPercentKey] ?? 65;
    const rtp = Math.min(0.98, Math.max(0.05, winPercent / 100));

    // If no real user bets in this round, fly naturally
    if (this.activeBets.length === 0) {
      const r = Math.random();
      if (r < 0.08) return 1.00;
      const raw = 0.96 / (1 - r);
      return +Math.min(35.0, Math.max(1.05, raw)).toFixed(2);
    }

    // Calculate minimum remaining win budget ratio across real players in this round
    let minAllowedMult = 10.0;
    let hasPositiveBudget = false;

    for (const bet of this.activeBets) {
      const user = db.findUserById(bet.userId);
      const stats = user?.casinoStats?.[this.gameKey] || { totalBet: bet.amount, totalWon: 0 };
      const allowedTotalWon = (stats.totalBet || bet.amount) * rtp;
      const remainingBudget = allowedTotalWon - (stats.totalWon || 0);

      if (remainingBudget <= 0) {
        minAllowedMult = Math.min(minAllowedMult, 1.00 + Math.random() * 0.16);
      } else {
        hasPositiveBudget = true;
        // Spread budget across ~2-3 winning rounds
        const maxWinThisRound = Math.max(bet.amount * 1.2, remainingBudget * (0.45 + Math.random() * 0.45));
        const targetMult = maxWinThisRound / bet.amount;
        minAllowedMult = Math.min(minAllowedMult, targetMult);
      }
    }

    if (!hasPositiveBudget) {
      // Budget exhausted for this 100 Tk cycle -> early crash (1.00x - 1.18x)
      return +(1.00 + Math.random() * 0.18).toFixed(2);
    }

    // Natural distribution capped by admin RTP budget
    const r = Math.random();
    let naturalCrash = r < 0.15 ? +(1.02 + Math.random() * 0.35).toFixed(2) : +(1.20 + Math.random() * 3.5).toFixed(2);
    const finalCrash = Math.min(naturalCrash, Math.max(1.05, +minAllowedMult.toFixed(2)));
    return +Math.min(25.0, Math.max(1.00, finalCrash)).toFixed(2);
  }

  startFlyingPhase() {
    this.phase = 'flying';
    this.multiplier = 1.00;
    this.crashPoint = this.computeRoundCrashPoint();
    this.flightStartTime = Date.now();

    this.broadcastState();

    if (this.tickTimer) clearInterval(this.tickTimer);
    this.tickTimer = setInterval(() => {
      const elapsedSec = (Date.now() - this.flightStartTime) / 1000;
      // Exponential curve matching Spribe Aviator pacing
      const nextMult = +Math.pow(Math.E, 0.085 * elapsedSec).toFixed(2);
      this.multiplier = nextMult;

      // Auto-cashout for crowd bets
      let betsUpdated = false;
      for (const cb of this.crowdBets) {
        if (!cb.cashedOut && nextMult >= cb.targetMult && nextMult < this.crashPoint) {
          cb.cashedOut = true;
          cb.cashoutMultiplier = cb.targetMult;
          cb.winAmount = +(cb.amount * cb.targetMult).toFixed(2);
          betsUpdated = true;
        }
      }

      // Auto-cashout for real users who enabled Auto Cash Out
      for (const bet of this.activeBets) {
        if (!bet.cashedOut && bet.autoCashout && nextMult >= bet.autoCashout && nextMult < this.crashPoint) {
          this.processCashout(bet.userId, bet.slot, bet.autoCashout);
          betsUpdated = true;
        }
      }

      if (nextMult >= this.crashPoint) {
        this.multiplier = this.crashPoint;
        clearInterval(this.tickTimer);
        this.handleCrash();
      } else {
        this.io.emit(`${this.eventPrefix}_tick`, {
          multiplier: this.multiplier,
          bets: betsUpdated ? this.getCombinedBets() : undefined
        });
      }
    }, 80);
  }

  handleCrash() {
    this.phase = 'crashed';
    this.history = [this.crashPoint, ...this.history].slice(0, 20);

    this.io.emit(`${this.eventPrefix}_crashed`, {
      crashPoint: this.crashPoint,
      history: this.history,
      bets: this.getCombinedBets()
    });

    setTimeout(() => {
      this.startWaitingPhase();
    }, 3500);
  }

  placeBet(userId, slot, amount, autoCashout = null) {
    const settings = db.getSettings();
    const avStatus = settings.gameStatuses?.[this.gameKey] || 'on';
    if (avStatus === 'off') {
      throw new Error(`${this.gameLabel} is currently disabled by Admin.`);
    }
    if (avStatus === 'maintenance') {
      throw new Error(`${this.gameLabel} is currently under maintenance. Please try again later.`);
    }
    if (this.phase !== 'waiting') {
      throw new Error('Please wait for the next round to place your bet.');
    }
    amount = parseFloat(amount);
    if (!amount || amount < 10 || amount > 10000) {
      throw new Error('Bet amount must be between 10 and 10,000 BDT.');
    }

    const existing = this.activeBets.find(b => b.userId === userId && b.slot === slot);
    if (existing) {
      throw new Error('You already placed a bet in this slot.');
    }

    const user = db.findUserById(userId);
    if (!user) throw new Error('User not found.');
    if ((user.balance || 0) < amount) {
      throw new Error('Insufficient balance! Please deposit funds.');
    }

    // Deduct balance & record wager in user's casinoStats
    const prevStats = user.casinoStats || {};
    const prevAviator = prevStats[this.gameKey] || { totalBet: 0, totalWon: 0 };
    const updatedStats = {
      ...prevStats,
      [this.gameKey]: {
        totalBet: +(prevAviator.totalBet + amount).toFixed(2),
        totalWon: prevAviator.totalWon
      }
    };

    const updatedUser = db.updateUser(userId, {
      balance: +(user.balance - amount).toFixed(2),
      casinoStats: updatedStats
    });

    const bet = {
      id: `bet-${Date.now()}-${slot}`,
      userId,
      username: user.username,
      slot,
      amount,
      autoCashout: autoCashout ? parseFloat(autoCashout) : null,
      cashedOut: false,
      cashoutMultiplier: null,
      winAmount: 0,
      isCrowd: false
    };

    this.activeBets.push(bet);
    this.io.emit(`${this.eventPrefix}_bets_update`, { bets: this.getCombinedBets() });

    return { bet, newBalance: updatedUser.balance };
  }

  cancelBet(userId, slot) {
    if (this.phase !== 'waiting') {
      throw new Error('Cannot cancel bet after flight has started.');
    }
    const idx = this.activeBets.findIndex(b => b.userId === userId && b.slot === slot);
    if (idx === -1) throw new Error('No active bet found.');

    const bet = this.activeBets[idx];
    this.activeBets.splice(idx, 1);

    const user = db.findUserById(userId);
    if (user) {
      const prevStats = user.casinoStats || {};
      const prevAviator = prevStats[this.gameKey] || { totalBet: 0, totalWon: 0 };
      const updatedUser = db.updateUser(userId, {
        balance: +(user.balance + bet.amount).toFixed(2),
        casinoStats: {
          ...prevStats,
          [this.gameKey]: {
            totalBet: Math.max(0, +(prevAviator.totalBet - bet.amount).toFixed(2)),
            totalWon: prevAviator.totalWon
          }
        }
      });
      this.io.emit(`${this.eventPrefix}_bets_update`, { bets: this.getCombinedBets() });
      return { refunded: bet.amount, newBalance: updatedUser.balance };
    }
    return { refunded: bet.amount };
  }

  processCashout(userId, slot, forcedMult = null) {
    if (this.phase !== 'flying') {
      throw new Error('Plane is not flying right now.');
    }
    const bet = this.activeBets.find(b => b.userId === userId && b.slot === slot && !b.cashedOut);
    if (!bet) {
      throw new Error('No active bet to cash out.');
    }

    const mult = forcedMult || this.multiplier;
    if (mult >= this.crashPoint) {
      throw new Error('Sorry, the plane flew away!');
    }

    const winAmount = +(bet.amount * mult).toFixed(2);
    bet.cashedOut = true;
    bet.cashoutMultiplier = mult;
    bet.winAmount = winAmount;

    const user = db.findUserById(userId);
    let newBalance = 0;
    if (user) {
      const prevStats = user.casinoStats || {};
      const prevAviator = prevStats[this.gameKey] || { totalBet: 0, totalWon: 0 };
      const updatedUser = db.updateUser(userId, {
        balance: +((user.balance || 0) + winAmount).toFixed(2),
        totalWins: (user.totalWins || 0) + 1,
        casinoStats: {
          ...prevStats,
          [this.gameKey]: {
            totalBet: prevAviator.totalBet,
            totalWon: +(prevAviator.totalWon + winAmount).toFixed(2)
          }
        }
      });
      newBalance = updatedUser.balance;

      db.createTransaction({
        id: require('uuid').v4(),
        userId,
        type: 'casino_win',
        amount: winAmount,
        fee: 0,
        status: 'approved',
        note: `${this.gameLabel} Cashout @ ${mult}x (Bet: ${bet.amount} ৳)`,
        createdAt: new Date().toISOString()
      });
    }

    this.io.emit(`${this.eventPrefix}_cashout_success`, {
      userId,
      slot,
      multiplier: mult,
      winAmount,
      newBalance,
      bets: this.getCombinedBets()
    });

    return { bet, winAmount, multiplier: mult, newBalance };
  }

  getCombinedBets() {
    return [...this.activeBets, ...this.crowdBets];
  }

  getState() {
    return {
      phase: this.phase,
      multiplier: this.multiplier,
      crashPoint: this.phase === 'crashed' ? this.crashPoint : null,
      waitTimeLeft: this.waitTimeLeft,
      roundId: this.roundId,
      history: this.history,
      bets: this.getCombinedBets()
    };
  }

  broadcastState() {
    this.io.emit(`${this.eventPrefix}_state`, this.getState());
  }
}

module.exports = AviatorEngine;
