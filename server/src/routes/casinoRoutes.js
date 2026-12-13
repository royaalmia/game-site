const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authMiddleware } = require('../auth');
const { spinSuperAce } = require('../games/SuperAceEngine');

const router = express.Router();

// Public game availability config (does not leak RTP percentages)
router.get('/config', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const settings = db.getSettings();
  res.json({
    gamesEnabled: settings.gamesEnabled || {
      ludo: true,
      chess: true,
      carrom: true,
      super_ace: true,
      aviator: true
    },
    gameStatuses: settings.gameStatuses || {
      ludo: 'on',
      chess: 'on',
      carrom: 'on',
      super_ace: 'on',
      aviator: 'on'
    },
    announcement: settings.announcement || '',
    banners: Array.isArray(settings.banners) ? settings.banners : [],
    commissionRate: settings.commissionRate ?? 0.05,
    minDeposit: settings.minDeposit ?? 50,
    minWithdraw: settings.minWithdraw ?? 100,
    minBet: 10,
    maxBet: settings.maxStake || 10000
  });
});

// Super Ace Spin Endpoint
router.post('/super-ace/spin', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const betAmount = parseFloat(req.body.betAmount || 10);
    const isFreeSpin = Boolean(req.body.isFreeSpin);

    if (!betAmount || betAmount < 5 || betAmount > 10000) {
      return res.status(400).json({ error: 'Bet amount must be between 5 and 10,000 BDT.' });
    }

    const user = db.findUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const settings = db.getSettings();
    const saStatus = settings.gameStatuses?.super_ace || (settings.gamesEnabled?.super_ace === false ? 'off' : 'on');
    if (saStatus === 'off') {
      return res.status(403).json({ error: 'Super Ace is currently disabled by Admin.' });
    }
    if (saStatus === 'maintenance') {
      return res.status(503).json({ error: 'Super Ace is currently under maintenance. Please try again later.' });
    }

    if (!isFreeSpin && (user.balance || 0) < betAmount) {
      return res.status(400).json({ error: 'Insufficient balance! Please deposit to continue.' });
    }

    const adminWinPercent = settings.casinoRtp?.superAceWinPercent ?? 65;
    const prevStats = user.casinoStats || {};
    const saStats = prevStats.super_ace || { totalBet: 0, totalWon: 0 };

    // Run Super Ace Engine with Admin Win % per 100 Tk budget
    const spinResult = spinSuperAce(betAmount, adminWinPercent, isFreeSpin, saStats);

    const wagerCost = isFreeSpin ? 0 : betAmount;
    const newBalance = +(((user.balance || 0) - wagerCost) + spinResult.totalWin).toFixed(2);

    const updatedStats = {
      ...prevStats,
      super_ace: {
        totalBet: +(saStats.totalBet + wagerCost).toFixed(2),
        totalWon: +(saStats.totalWon + spinResult.totalWin).toFixed(2)
      }
    };

    db.updateUser(userId, {
      balance: newBalance,
      totalWins: spinResult.totalWin > 0 ? (user.totalWins || 0) + 1 : (user.totalWins || 0),
      casinoStats: updatedStats
    });

    if (spinResult.totalWin > 0) {
      db.createTransaction({
        id: uuidv4(),
        userId,
        type: 'casino_win',
        amount: spinResult.totalWin,
        fee: 0,
        status: 'approved',
        note: `Super Ace Win (Bet: ${wagerCost} ৳, Max Mult: x${spinResult.maxMultiplier})`,
        createdAt: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      ...spinResult,
      newBalance
    });
  } catch (err) {
    console.error('Super Ace Spin Error:', err);
    res.status(500).json({ error: 'Failed to process spin.' });
  }
});

// ==================== CRAZY 777 SPIN ====================
router.post('/crazy777/spin', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const betAmount = parseFloat(req.body.betAmount);
    if (isNaN(betAmount) || betAmount < 3 || betAmount > 5000) {
      return res.status(400).json({ error: 'Bet amount must be between 3 and 5000 BDT.' });
    }

    const settings = db.getSettings();
    const st = settings.gameStatuses?.crazy777 || 'on';
    if (st === 'off') return res.status(403).json({ error: 'Crazy 777 is currently disabled by Admin.' });
    if (st === 'maintenance') return res.status(403).json({ error: 'Crazy 777 is currently under maintenance.' });

    const user = db.findUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if ((user.balance || 0) < betAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance.' });
    }

    const winPct = parseFloat(settings.casinoRtp?.crazy777WinPercent ?? 65);
    const isWin = Math.random() * 100 < (winPct / 4.5);
    const MAIN_SYMS = ['777_FIRE', '777_RED', '7_SINGLE', 'BAR_GREEN', 'BAR_BLUE'];
    const BONUS_SYMS = ['NONE', '2x', '5x', '10x', '$+', '$$+', 'RESPIN'];

    let reels, bonusReel, baseMult = 0;
    if (isWin) {
      const r = Math.random();
      if (r < 0.06) {
        reels = ['777_FIRE', '777_FIRE', '777_FIRE'];
        baseMult = 25;
      } else if (r < 0.18) {
        reels = ['777_RED', '777_RED', '777_RED'];
        baseMult = 10;
      } else if (r < 0.38) {
        reels = ['BAR_GREEN', 'BAR_GREEN', 'BAR_GREEN'];
        baseMult = 4;
      } else if (r < 0.65) {
        reels = ['BAR_BLUE', 'BAR_BLUE', 'BAR_BLUE'];
        baseMult = 2.5;
      } else {
        reels = ['7_SINGLE', 'BAR_BLUE', '7_SINGLE'];
        baseMult = 1.5;
      }
      const bRoll = Math.random();
      bonusReel = bRoll < 0.12 ? '5x' : bRoll < 0.35 ? '2x' : bRoll < 0.55 ? '$+' : 'NONE';
    } else {
      reels = [
        MAIN_SYMS[Math.floor(Math.random() * MAIN_SYMS.length)],
        MAIN_SYMS[Math.floor(Math.random() * MAIN_SYMS.length)],
        MAIN_SYMS[Math.floor(Math.random() * MAIN_SYMS.length)]
      ];
      if (reels[0] === reels[1] && reels[1] === reels[2]) {
        reels[2] = reels[2] === 'BAR_BLUE' ? '7_SINGLE' : 'BAR_BLUE';
      }
      bonusReel = Math.random() < 0.2 ? 'NONE' : BONUS_SYMS[Math.floor(Math.random() * BONUS_SYMS.length)];
    }

    let finalMult = baseMult;
    if (baseMult > 0) {
      if (bonusReel === '10x') finalMult *= 10;
      else if (bonusReel === '5x') finalMult *= 5;
      else if (bonusReel === '2x') finalMult *= 2;
      else if (bonusReel === '$$+') finalMult += 5;
      else if (bonusReel === '$+') finalMult += 1;
    }

    const totalWin = +((betAmount * finalMult).toFixed(2));
    const newBalance = +((user.balance || 0) - betAmount + totalWin).toFixed(2);

    const prevStats = user.casinoStats || {};
    const cStats = prevStats.crazy777 || { totalBet: 0, totalWon: 0 };
    const netDelta = totalWin - betAmount;
    db.updateUser(userId, {
      balance: newBalance,
      totalWon: netDelta > 0 ? +((user.totalWon || 0) + netDelta).toFixed(2) : (user.totalWon || 0),
      totalLost: netDelta < 0 ? +((user.totalLost || 0) + Math.abs(netDelta)).toFixed(2) : (user.totalLost || 0),
      casinoStats: {
        ...prevStats,
        crazy777: {
          totalBet: +(cStats.totalBet + betAmount).toFixed(2),
          totalWon: +(cStats.totalWon + totalWin).toFixed(2)
        }
      }
    });

    if (totalWin > 0) {
      db.createTransaction({
        id: uuidv4(),
        userId,
        type: 'casino_win',
        amount: totalWin,
        fee: 0,
        status: 'approved',
        note: `Crazy 777 Win (Bet: ${betAmount} BDT, Bonus: ${bonusReel})`,
        createdAt: new Date().toISOString()
      });
    }

    res.json({ success: true, reels, bonusReel, totalWin, newBalance });
  } catch (err) {
    console.error('Crazy777 Error:', err);
    res.status(500).json({ error: 'Failed to spin Crazy 777.' });
  }
});

// ==================== FORTUNE GEMS 500 SPIN ====================
router.post('/fortune-gems/spin', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const betAmount = parseFloat(req.body.betAmount);
    if (isNaN(betAmount) || betAmount < 5 || betAmount > 5000) {
      return res.status(400).json({ error: 'Bet amount must be between 5 and 5000 BDT.' });
    }

    const settings = db.getSettings();
    const st = settings.gameStatuses?.fortune_gems || 'on';
    if (st === 'off') return res.status(403).json({ error: 'Fortune Gems 500 is currently disabled by Admin.' });
    if (st === 'maintenance') return res.status(403).json({ error: 'Fortune Gems 500 is currently under maintenance.' });

    const user = db.findUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if ((user.balance || 0) < betAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance.' });
    }

    const winPct = parseFloat(settings.casinoRtp?.fortuneGemsWinPercent ?? 65);
    const isWin = Math.random() * 100 < (winPct / 2.8);
    const SYMS = ['RUBY', 'SAPPHIRE', 'EMERALD', 'A', 'K', 'Q', 'J'];
    const MULTS = ['1x', '2x', '3x', '5x', '10x', 'ExNudge', '100x', '500x'];

    // 3 columns x 3 rows
    const grid = Array.from({ length: 3 }, () =>
      Array.from({ length: 3 }, () => SYMS[Math.floor(Math.random() * SYMS.length)])
    );

    let multSym = '1x';
    let baseWin = 0;
    if (isWin) {
      const winSym = Math.random() < 0.25 ? 'RUBY' : Math.random() < 0.55 ? 'SAPPHIRE' : 'A';
      // Put winning line across middle row
      grid[0][1] = winSym;
      grid[1][1] = winSym;
      grid[2][1] = winSym;
      const multPick = Math.random();
      multSym = multPick < 0.05 ? '10x' : multPick < 0.2 ? '5x' : multPick < 0.5 ? '3x' : '2x';
      const multNum = parseInt(multSym) || 1;
      const symBase = winSym === 'RUBY' ? 1.5 : winSym === 'SAPPHIRE' ? 1.0 : 0.6;
      baseWin = betAmount * symBase * multNum;
    } else {
      if (grid[0][1] === grid[1][1] && grid[1][1] === grid[2][1]) {
        grid[2][1] = grid[2][1] === 'J' ? 'Q' : 'J';
      }
      multSym = MULTS[Math.floor(Math.random() * 4)];
    }

    const totalWin = +baseWin.toFixed(2);
    const newBalance = +((user.balance || 0) - betAmount + totalWin).toFixed(2);

    const prevStats = user.casinoStats || {};
    const fgStats = prevStats.fortune_gems || { totalBet: 0, totalWon: 0 };
    const netDelta = totalWin - betAmount;
    db.updateUser(userId, {
      balance: newBalance,
      totalWon: netDelta > 0 ? +((user.totalWon || 0) + netDelta).toFixed(2) : (user.totalWon || 0),
      totalLost: netDelta < 0 ? +((user.totalLost || 0) + Math.abs(netDelta)).toFixed(2) : (user.totalLost || 0),
      casinoStats: {
        ...prevStats,
        fortune_gems: {
          totalBet: +(fgStats.totalBet + betAmount).toFixed(2),
          totalWon: +(fgStats.totalWon + totalWin).toFixed(2)
        }
      }
    });

    if (totalWin > 0) {
      db.createTransaction({
        id: uuidv4(),
        userId,
        type: 'casino_win',
        amount: totalWin,
        fee: 0,
        status: 'approved',
        note: `Fortune Gems 500 Win (Bet: ${betAmount} BDT, Mult: ${multSym})`,
        createdAt: new Date().toISOString()
      });
    }

    res.json({ success: true, grid, multSym, totalWin, newBalance });
  } catch (err) {
    console.error('FortuneGems Error:', err);
    res.status(500).json({ error: 'Failed to spin Fortune Gems 500.' });
  }
});

// ==================== JETX CRASH ENDPOINTS ====================
const activeJetxRounds = new Map();

router.post('/jetx/start', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const betAmount = parseFloat(req.body.betAmount);
    if (isNaN(betAmount) || betAmount < 10 || betAmount > 10000) {
      return res.status(400).json({ error: 'Bet amount must be between 10 and 10,000 BDT.' });
    }

    const settings = db.getSettings();
    const st = settings.gameStatuses?.jetx || 'on';
    if (st === 'off') return res.status(403).json({ error: 'JetX is currently disabled by Admin.' });
    if (st === 'maintenance') return res.status(403).json({ error: 'JetX is currently under maintenance.' });

    const user = db.findUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if ((user.balance || 0) < betAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance.' });
    }

    const newBalance = +((user.balance || 0) - betAmount).toFixed(2);
    const prevStats = user.casinoStats || {};
    const jStats = prevStats.jetx || { totalBet: 0, totalWon: 0 };
    db.updateUser(userId, {
      balance: newBalance,
      casinoStats: {
        ...prevStats,
        jetx: { totalBet: +(jStats.totalBet + betAmount).toFixed(2), totalWon: jStats.totalWon }
      }
    });

    const winPct = parseFloat(settings.casinoRtp?.jetxWinPercent ?? 65);
    const edgeFactor = Math.max(0.25, Math.min(0.97, winPct / 100));
    const r = Math.random();
    const rawCrash = r < (1 - edgeFactor) * 0.5 ? 1.05 + Math.random() * 0.25 : 0.96 / (1 - Math.random() * 0.94);
    const crashPoint = +Math.min(50, Math.max(1.04, rawCrash)).toFixed(2);

    const roundId = uuidv4();
    activeJetxRounds.set(roundId, { userId, betAmount, crashPoint, cashedOut: false });
    setTimeout(() => activeJetxRounds.delete(roundId), 120000);

    res.json({ success: true, roundId, crashPoint, newBalance });
  } catch (err) {
    console.error('JetX Start Error:', err);
    res.status(500).json({ error: 'Failed to start JetX round.' });
  }
});

router.post('/jetx/cashout', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const { roundId, multiplier } = req.body;
    const round = activeJetxRounds.get(roundId);
    if (!round || round.userId !== userId) {
      return res.status(404).json({ error: 'JetX round expired or not found.' });
    }
    if (round.cashedOut) {
      return res.status(400).json({ error: 'Already cashed out.' });
    }
    const mult = parseFloat(multiplier);
    if (isNaN(mult) || mult < 1.01 || mult > round.crashPoint) {
      return res.status(400).json({ error: 'Jet already crashed before cashout!' });
    }

    round.cashedOut = true;
    const winAmount = +(round.betAmount * mult).toFixed(2);
    const user = db.findUserById(userId);
    const newBalance = +((user.balance || 0) + winAmount).toFixed(2);

    const prevStats = user.casinoStats || {};
    const jStats = prevStats.jetx || { totalBet: 0, totalWon: 0 };
    db.updateUser(userId, {
      balance: newBalance,
      casinoStats: {
        ...prevStats,
        jetx: { totalBet: jStats.totalBet, totalWon: +(jStats.totalWon + winAmount).toFixed(2) }
      }
    });

    db.createTransaction({
      id: uuidv4(),
      userId,
      type: 'casino_win',
      amount: winAmount,
      fee: 0,
      status: 'approved',
      note: `JetX Cashout @ ${mult.toFixed(2)}x (Bet: ${round.betAmount} BDT)`,
      createdAt: new Date().toISOString()
    });

    res.json({ success: true, winAmount, newBalance });
  } catch (err) {
    console.error('JetX Cashout Error:', err);
    res.status(500).json({ error: 'Failed to cash out.' });
  }
});

// ==================== MONEY COMING SPIN ====================
router.post('/money-coming/spin', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const betAmount = parseFloat(req.body.betAmount);
    if (isNaN(betAmount) || betAmount < 1 || betAmount > 5000) {
      return res.status(400).json({ error: 'Bet amount must be between 1 and 5000 BDT.' });
    }

    const settings = db.getSettings();
    const st = settings.gameStatuses?.money_coming || 'on';
    if (st === 'off') return res.status(403).json({ error: 'Money Coming is currently disabled by Admin.' });
    if (st === 'maintenance') return res.status(403).json({ error: 'Money Coming is currently under maintenance.' });

    const user = db.findUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if ((user.balance || 0) < betAmount) {
      return res.status(400).json({ error: 'Insufficient wallet balance.' });
    }

    const winPct = parseFloat(settings.casinoRtp?.moneyComingWinPercent ?? 65);
    const isWin = Math.random() * 100 < (winPct / 3.5);
    const NUM_SYMS = ['10', '5', '1', '0', '00'];
    const BONUS_SYMS = ['NONE', '2x', '5x', '10x', 'RESPIN', 'WHEEL'];

    let reels, bonusReel, baseWin = 0, wheelPrize = 0;
    if (isWin) {
      const r = Math.random();
      if (r < 0.12 && betAmount >= 5) {
        reels = ['10', '5', '5'];
        bonusReel = 'WHEEL';
        const wheelOptions = [50, 100, 150, 200, 300, 500];
        wheelPrize = wheelOptions[Math.floor(Math.random() * wheelOptions.length)];
        baseWin = wheelPrize;
      } else if (r < 0.35) {
        reels = ['10', '0', '0'];
        bonusReel = Math.random() < 0.3 ? '2x' : 'NONE';
        baseWin = betAmount * 4 * (bonusReel === '2x' ? 2 : 1);
      } else {
        reels = ['1', '5', '0'];
        bonusReel = Math.random() < 0.25 ? '2x' : 'NONE';
        baseWin = betAmount * 1.8 * (bonusReel === '2x' ? 2 : 1);
      }
    } else {
      reels = [
        NUM_SYMS[Math.floor(Math.random() * NUM_SYMS.length)],
        NUM_SYMS[Math.floor(Math.random() * NUM_SYMS.length)],
        NUM_SYMS[Math.floor(Math.random() * NUM_SYMS.length)]
      ];
      bonusReel = Math.random() < 0.3 ? 'NONE' : BONUS_SYMS[Math.floor(Math.random() * BONUS_SYMS.length)];
    }

    const totalWin = +baseWin.toFixed(2);
    const newBalance = +((user.balance || 0) - betAmount + totalWin).toFixed(2);

    const prevStats = user.casinoStats || {};
    const mStats = prevStats.money_coming || { totalBet: 0, totalWon: 0 };
    const netDelta = totalWin - betAmount;
    db.updateUser(userId, {
      balance: newBalance,
      totalWon: netDelta > 0 ? +((user.totalWon || 0) + netDelta).toFixed(2) : (user.totalWon || 0),
      totalLost: netDelta < 0 ? +((user.totalLost || 0) + Math.abs(netDelta)).toFixed(2) : (user.totalLost || 0),
      casinoStats: {
        ...prevStats,
        money_coming: {
          totalBet: +(mStats.totalBet + betAmount).toFixed(2),
          totalWon: +(mStats.totalWon + totalWin).toFixed(2)
        }
      }
    });

    if (totalWin > 0) {
      db.createTransaction({
        id: uuidv4(),
        userId,
        type: 'casino_win',
        amount: totalWin,
        fee: 0,
        status: 'approved',
        note: `Money Coming Win (Bet: ${betAmount} BDT, Bonus: ${bonusReel})`,
        createdAt: new Date().toISOString()
      });
    }

    res.json({ success: true, reels, bonusReel, wheelPrize, totalWin, newBalance });
  } catch (err) {
    console.error('Money Coming Error:', err);
    res.status(500).json({ error: 'Failed to spin Money Coming.' });
  }
});

module.exports = router;
