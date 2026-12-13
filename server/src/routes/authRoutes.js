const express = require('express');
const router = express.Router();
const authService = require('../auth');
const db = require('../db');

router.post('/register', async (req, res) => {
  try {
    const { username, email, phone, password, referredBy } = req.body;
    const result = await authService.register({ username, email, phone, password, referredBy });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const emailOrUsername = req.body.emailOrUsername || req.body.login || req.body.email || req.body.username;
    const { password } = req.body;
    const result = await authService.login({ emailOrUsername, password });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/me', authService.authMiddleware, (req, res) => {
  const user = db.findUserById(req.user.id);
  const { passwordHash: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

router.put('/profile', authService.authMiddleware, (req, res) => {
  try {
    const { fullName, phone, altPhone, dob, address, avatar, withdrawMethod, withdrawNumber } = req.body;
    const updates = {};
    if (fullName !== undefined) updates.fullName = String(fullName).trim();
    if (phone !== undefined && !req.user.phone) updates.phone = String(phone).trim();
    if (altPhone !== undefined) {
      const cleanAlt = String(altPhone).trim();
      if (cleanAlt && !/^01[3-9]\d{8}$/.test(cleanAlt)) {
        return res.status(400).json({ error: 'Alternative number must be an 11-digit mobile number (e.g., 017XXXXXXXX).' });
      }
      updates.altPhone = cleanAlt;
    }
    if (dob !== undefined) updates.dob = String(dob).trim();
    if (address !== undefined) updates.address = String(address).trim();
    if (avatar !== undefined) updates.avatar = avatar;
    if (withdrawMethod !== undefined) {
      const allowed = ['bKash', 'Nagad', 'Rocket'];
      if (!allowed.includes(withdrawMethod)) {
        return res.status(400).json({ error: 'Invalid withdrawal method.' });
      }
      updates.withdrawMethod = withdrawMethod;
    }
    if (withdrawNumber !== undefined) {
      const cleanNum = String(withdrawNumber).trim();
      if (cleanNum && !/^01[3-9]\d{8}$/.test(cleanNum)) {
        return res.status(400).json({ error: 'Please enter a valid 11-digit mobile number (e.g., 017XXXXXXXX).' });
      }
      updates.withdrawNumber = cleanNum;
    }

    const updatedUser = db.updateUser(req.user.id, updates);
    const { passwordHash: _, ...safeUser } = updatedUser;
    res.json({ success: true, user: safeUser });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
