const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const BACKUP_FILE = path.join(DATA_DIR, 'database.backup.json');

const defaultData = {
  users: [],
  transactions: [],
  matches: [],
  friend_requests: [],
  friendships: [],
  notifications: [],
  complaints: [],
  tournaments: [],
  audit_logs: [],
  system_logs: [],
  game_settings: {
    commissionRate: 0.05, // 5%
    minStake: 20,
    maxStake: 10000,
    minDeposit: 50,
    minWithdraw: 100,
    turnTimeLimit: 20,
    maintenanceMode: false,
    autoApproveDeposits: false,
    announcement: 'Welcome to bd999.live! Invite friends and earn 10 BDT instant bonus!',
    supportPhone: '01700-000000',
    paymentNumbers: {
      bKash: '01711-000000 (Personal Send Money)',
      Nagad: '01811-000000 (Personal Send Money)',
      Rocket: '01911-000000 (Personal Send Money)'
    },
    paymentLogos: {
      bKash: '',
      Nagad: '',
      Rocket: ''
    },
    paymentMethods: [
      { id: 'bkash', name: 'bKash', number: '01711-000000', logo: '', enabled: true },
      { id: 'nagad', name: 'Nagad', number: '01811-000000', logo: '', enabled: true },
      { id: 'rocket', name: 'Rocket', number: '01911-000000', logo: '', enabled: true }
    ],
    gamesEnabled: {
      ludo: true,
      chess: true,
      carrom: true,
      super_ace: true,
      aviator: true,
      crazy777: true,
      fortune_gems: true,
      jetx: true,
      money_coming: true
    },
    gameStatuses: {
      ludo: 'on',
      chess: 'on',
      carrom: 'on',
      super_ace: 'on',
      aviator: 'on',
      crazy777: 'on',
      fortune_gems: 'on',
      jetx: 'on',
      money_coming: 'on'
    },
    casinoRtp: {
      superAceWinPercent: 65,
      aviatorWinPercent: 65,
      crazy777WinPercent: 65,
      fortuneGemsWinPercent: 65,
      jetxWinPercent: 65,
      moneyComingWinPercent: 65
    }
  }
};

class Database {
  constructor() {
    this.ensureDataDir();
    this.data = this.load();
    this._syncTimer = null;
  }

  async syncFromRemote() {
    const token = process.env.GIST_TOKEN;
    const gistId = process.env.GIST_ID;
    if (!token || !gistId) return;
    try {
      const res = await fetch(`https://api.github.com/gists/${gistId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'bd999-live-server'
        }
      });
      if (!res.ok) {
        console.warn('Gist load failed with status:', res.status);
        return;
      }
      const gist = await res.json();
      const raw = gist?.files?.['database.json']?.content;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users)) {
          this.data = { ...defaultData, ...parsed };
          const payload = JSON.stringify(this.data, null, 2);
          fs.writeFileSync(DB_FILE, payload, 'utf-8');
          fs.writeFileSync(BACKUP_FILE, payload, 'utf-8');
          console.log(`☁️ Synced ${this.data.users.length} users from remote Gist backup.`);
        }
      }
    } catch (err) {
      console.warn('Remote Gist sync load error:', err.message);
    }
  }

  scheduleRemoteSync() {
    const token = process.env.GIST_TOKEN;
    const gistId = process.env.GIST_ID;
    if (!token || !gistId) return;
    if (this._syncTimer) clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(async () => {
      try {
        await fetch(`https://api.github.com/gists/${gistId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': 'bd999-live-server'
          },
          body: JSON.stringify({
            files: {
              'database.json': {
                content: JSON.stringify(this.data, null, 2)
              }
            }
          })
        });
      } catch (err) {
        console.warn('Remote Gist sync save error:', err.message);
      }
    }, 1200);
  }

  ensureDataDir() {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      if (fs.existsSync(BACKUP_FILE)) {
        fs.copyFileSync(BACKUP_FILE, DB_FILE);
      } else {
        fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), 'utf-8');
      }
    }
  }

  load() {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      return { ...defaultData, ...parsed };
    } catch (err) {
      console.error('Error reading database, checking backup:', err);
      try {
        if (fs.existsSync(BACKUP_FILE)) {
          const backupContent = fs.readFileSync(BACKUP_FILE, 'utf-8');
          const parsedBackup = JSON.parse(backupContent);
          return { ...defaultData, ...parsedBackup };
        }
      } catch (backupErr) {
        console.error('Backup recovery failed:', backupErr);
      }
      return { ...defaultData };
    }
  }

  save() {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      const payload = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(tempPath, payload, 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
      // Maintain rolling backup so user records are never lost on write interruption
      if (this.data.users && this.data.users.length > 0) {
        fs.writeFileSync(BACKUP_FILE, payload, 'utf-8');
      }
      this.scheduleRemoteSync();
    } catch (err) {
      console.error('Error writing database:', err);
    }
  }

  exportBackup() {
    this.data = this.load();
    return this.data;
  }

  importBackup(backupData) {
    if (!backupData || !Array.isArray(backupData.users)) {
      throw new Error('Invalid backup format.');
    }
    this.data = { ...defaultData, ...backupData };
    this.save();
    return { users: this.data.users.length, transactions: (this.data.transactions || []).length };
  }

  // --- Users ---
  getUsers() {
    this.data = this.load();
    return this.data.users;
  }

  findUserById(id) {
    return this.data.users.find(u => u.id === id);
  }

  findUserByEmail(email) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserByPhone(phone) {
    return this.data.users.find(u => u.phone === phone);
  }

  findUserByReferralCode(code) {
    return this.data.users.find(u => u.referralCode && u.referralCode.toUpperCase() === code.toUpperCase());
  }

  createUser(user) {
    this.data.users.push(user);
    this.save();
    return user;
  }

  updateUser(id, updates) {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.users[idx];
    }
    return null;
  }

  deleteUser(id) {
    this.data = this.load();
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      const deleted = this.data.users.splice(idx, 1)[0];
      this.save();
      return deleted;
    }
    return null;
  }

  // --- Transactions ---
  getTransactions(filter = {}) {
    this.data = this.load();
    let list = this.data.transactions;
    if (filter.userId) {
      list = list.filter(t => t.userId === filter.userId);
    }
    if (filter.type) {
      list = list.filter(t => t.type === filter.type);
    }
    if (filter.status) {
      list = list.filter(t => t.status === filter.status);
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  createTransaction(trx) {
    this.data.transactions.push(trx);
    this.save();
    return trx;
  }

  updateTransaction(id, updates) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.transactions[idx] = { ...this.data.transactions[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.transactions[idx];
    }
    return null;
  }

  // --- Matches ---
  getMatches(filter = {}) {
    this.data = this.load();
    let list = this.data.matches;
    if (filter.userId) {
      list = list.filter(m => m.players && m.players.some(p => p.userId === filter.userId));
    }
    if (filter.gameType) {
      list = list.filter(m => m.gameType === filter.gameType);
    }
    if (filter.status) {
      list = list.filter(m => m.status === filter.status);
    }
    return list.sort((a, b) => new Date(b.startedAt || b.createdAt) - new Date(a.startedAt || a.createdAt));
  }

  findMatchById(id) {
    return this.data.matches.find(m => m.id === id);
  }

  findMatchByRoomCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    return this.data.matches.find(
      m => String(m.roomCode || '').trim().toUpperCase() === clean && m.status !== 'completed' && m.status !== 'cancelled'
    );
  }

  createMatch(match) {
    this.data.matches.push(match);
    this.save();
    return match;
  }

  updateMatch(id, updates) {
    const idx = this.data.matches.findIndex(m => m.id === id);
    if (idx !== -1) {
      this.data.matches[idx] = { ...this.data.matches[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.matches[idx];
    }
    return null;
  }

  // --- Friends System ---
  getFriendRequests(userId) {
    return this.data.friend_requests.filter(r => r.toUserId === userId && r.status === 'pending');
  }

  createFriendRequest(req) {
    this.data.friend_requests.push(req);
    this.save();
    return req;
  }

  updateFriendRequest(id, status) {
    const req = this.data.friend_requests.find(r => r.id === id);
    if (req) {
      req.status = status;
      req.updatedAt = new Date().toISOString();
      if (status === 'accepted') {
        this.data.friendships.push({
          id: `${req.fromUserId}_${req.toUserId}`,
          user1: req.fromUserId,
          user2: req.toUserId,
          createdAt: new Date().toISOString()
        });
      }
      this.save();
    }
    return req;
  }

  getUserFriends(userId) {
    const friendships = this.data.friendships.filter(f => f.user1 === userId || f.user2 === userId);
    const friendIds = friendships.map(f => f.user1 === userId ? f.user2 : f.user1);
    return this.data.users
      .filter(u => friendIds.includes(u.id))
      .map(u => {
        const { passwordHash: _, ...safe } = u;
        return safe;
      });
  }

  // --- Notifications ---
  getNotifications(userId) {
    return (this.data.notifications || [])
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 30);
  }

  createNotification(notif) {
    if (!this.data.notifications) this.data.notifications = [];
    this.data.notifications.push(notif);
    this.save();
    return notif;
  }

  markNotificationsRead(userId) {
    if (!this.data.notifications) return;
    this.data.notifications.forEach(n => {
      if (n.userId === userId) n.read = true;
    });
    this.save();
  }

  // --- Complaints / Disputes ---
  getComplaints(filter = {}) {
    this.data = this.load();
    let list = this.data.complaints || [];
    if (filter.userId) list = list.filter(c => c.userId === filter.userId);
    if (filter.status) list = list.filter(c => c.status === filter.status);
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  createComplaint(complaint) {
    this.data = this.load();
    if (!this.data.complaints) this.data.complaints = [];
    this.data.complaints.push(complaint);
    this.save();
    return complaint;
  }

  updateComplaint(id, updates) {
    this.data = this.load();
    if (!this.data.complaints) return null;
    const idx = this.data.complaints.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.complaints[idx] = { ...this.data.complaints[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.complaints[idx];
    }
    return null;
  }

  // --- Tournaments ---
  getTournaments() {
    this.data = this.load();
    return this.data.tournaments || [];
  }

  createTournament(t) {
    if (!this.data.tournaments) this.data.tournaments = [];
    this.data.tournaments.push(t);
    this.save();
    return t;
  }

  updateTournament(id, updates) {
    if (!this.data.tournaments) return null;
    const idx = this.data.tournaments.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.tournaments[idx] = { ...this.data.tournaments[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.tournaments[idx];
    }
    return null;
  }

  // --- Audit Logs ---
  getAuditLogs() {
    this.data = this.load();
    return (this.data.audit_logs || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 50);
  }

  createAuditLog({ action, target, admin, details }) {
    this.data = this.load();
    if (!this.data.audit_logs) this.data.audit_logs = [];
    const log = {
      id: require('uuid').v4(),
      action,
      target,
      admin: admin || 'Admin',
      details: details || '',
      createdAt: new Date().toISOString()
    };
    this.data.audit_logs.push(log);
    this.save();
    return log;
  }

  // --- Settings ---
  getSettings() {
    this.data = this.load();
    const gs = this.data.game_settings || {};
    return {
      ...defaultData.game_settings,
      ...gs,
      gamesEnabled: { ...defaultData.game_settings.gamesEnabled, ...(gs.gamesEnabled || {}) },
      gameStatuses: { ...defaultData.game_settings.gameStatuses, ...(gs.gameStatuses || {}) },
      casinoRtp: { ...defaultData.game_settings.casinoRtp, ...(gs.casinoRtp || {}) }
    };
  }

  updateSettings(updates) {
    const current = this.getSettings();
    this.data.game_settings = {
      ...current,
      ...updates,
      gamesEnabled: { ...current.gamesEnabled, ...(updates.gamesEnabled || {}) },
      gameStatuses: { ...current.gameStatuses, ...(updates.gameStatuses || {}) },
      casinoRtp: { ...current.casinoRtp, ...(updates.casinoRtp || {}) }
    };
    this.save();
    return this.data.game_settings;
  }
}

const db = new Database();
module.exports = db;
