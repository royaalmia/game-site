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

module.exports = router;
