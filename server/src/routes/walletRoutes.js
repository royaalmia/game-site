const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../auth');
const wallet = require('../wallet');
const db = require('../db');

router.get('/summary', authMiddleware, (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const user = db.findUserById(req.user.id);
  const transactions = db.getTransactions({ userId: req.user.id });
  const settings = db.getSettings();

  const defaultMethods = [
    { id: 'bkash', name: 'bKash', number: settings.paymentNumbers?.bKash || '01711-000000', logo: settings.paymentLogos?.bKash || '', enabled: true },
    { id: 'nagad', name: 'Nagad', number: settings.paymentNumbers?.Nagad || '01811-000000', logo: settings.paymentLogos?.Nagad || '', enabled: true },
    { id: 'rocket', name: 'Rocket', number: settings.paymentNumbers?.Rocket || '01911-000000', logo: settings.paymentLogos?.Rocket || '', enabled: true }
  ];

  res.json({
    balance: user.balance || 0,
    escrowBalance: user.escrowBalance || 0,
    totalWon: user.totalWon || 0,
    matchesPlayed: user.matchesPlayed || 0,
    matchesWon: user.matchesWon || 0,
    recentTransactions: transactions.slice(0, 20),
    paymentNumbers: settings.paymentNumbers || {},
    paymentLogos: settings.paymentLogos || {},
    paymentMethods: Array.isArray(settings.paymentMethods) ? settings.paymentMethods : defaultMethods,
    minDeposit: settings.minDeposit ?? 50,
    minWithdraw: settings.minWithdraw ?? 100,
    withdrawMethod: user.withdrawMethod || 'bKash',
    withdrawNumber: user.withdrawNumber || ''
  });
});

router.post('/deposit', authMiddleware, async (req, res) => {
  try {
    const user = db.findUserById(req.user.id);
    const allowedNumbers = [user?.phone, user?.altPhone].map(n => (n || '').trim()).filter(Boolean);
    let { method, senderNumber, amount, transactionId } = req.body;
    if (allowedNumbers.length > 0) {
      const cleanSender = (senderNumber || '').trim();
      senderNumber = allowedNumbers.includes(cleanSender) ? cleanSender : allowedNumbers[0];
    }
    const trx = await wallet.requestDeposit(req.user.id, {
      method,
      senderNumber,
      amount,
      transactionId
    });
    res.json({ success: true, transaction: trx });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/withdraw', authMiddleware, async (req, res) => {
  try {
    const user = db.findUserById(req.user.id);
    const method = req.body.method || user?.withdrawMethod || 'bKash';
    const allowedNumbers = [user?.phone, user?.altPhone].map(n => (n || '').trim()).filter(Boolean);
    let accountNo = (req.body.accountNo || '').trim();
    if (allowedNumbers.length > 0) {
      accountNo = allowedNumbers.includes(accountNo) ? accountNo : allowedNumbers[0];
    } else if (!accountNo) {
      accountNo = user?.withdrawNumber;
    }
    const { amount } = req.body;
    const trx = await wallet.requestWithdrawal(req.user.id, {
      method,
      accountNo,
      amount
    });
    res.json({ success: true, transaction: trx });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/transactions', authMiddleware, (req, res) => {
  const transactions = db.getTransactions({ userId: req.user.id });
  res.json({ transactions });
});

router.get('/history', authMiddleware, (req, res) => {
  const transactions = db.getTransactions({ userId: req.user.id });
  res.json({ transactions });
});

// Claim Real Daily Streak Bonus (+20 BDT)
router.post('/claim-daily', authMiddleware, (req, res) => {
  try {
    const user = db.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const todayStr = new Date().toISOString().split('T')[0];
    if (user.lastDailyBonusDate === todayStr) {
      return res.status(400).json({ error: 'Daily bonus already claimed for today! Come back tomorrow.' });
    }

    const updated = db.updateUser(user.id, {
      balance: (user.balance || 0) + 20.0,
      lastDailyBonusDate: todayStr
    });

    db.createTransaction({
      id: require('uuid').v4(),
      userId: user.id,
      type: 'daily_bonus',
      amount: 20.0,
      fee: 0,
      status: 'completed',
      note: 'Daily Streak Login Bonus (+20 BDT)',
      createdAt: new Date().toISOString()
    });

    const { passwordHash: _, ...safe } = updated;
    res.json({ success: true, user: safe, amount: 20.0 });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
