/**
 * Carrom Board Game Engine for 1v1 Matches
 * Board: 600x600 coordinate system with 4 corner pockets
 * Coins: 9 White (10 pts), 9 Black (10 pts), 1 Red Queen (25 pts)
 */

class CarromEngine {
  constructor(playerList) {
    this.players = [
      {
        userId: playerList[0].userId,
        username: playerList[0].username,
        avatar: playerList[0].avatar,
        side: 'white', // pockets white coins
        score: 0,
        pocketedCount: 0,
        skipCount: 0
      },
      {
        userId: playerList[1].userId,
        username: playerList[1].username,
        avatar: playerList[1].avatar,
        side: 'black', // pockets black coins
        score: 0,
        pocketedCount: 0,
        skipCount: 0
      }
    ];

    this.currentTurnIndex = 0;
    this.winner = null;
    this.logs = [];
    this.turnDeadline = Date.now() + 25000;
    this.queenCoverPending = false;
    this.queenCoverPlayer = null;

    // Coins on board
    this.coins = this.initCoins();
  }

  initCoins() {
    // Generate initial cluster in center (300, 300)
    const list = [];
    // Red Queen at exact center
    list.push({ id: 'queen', type: 'queen', x: 300, y: 300, radius: 14, pocketed: false });

    // Inner circle: 6 alternating white/black coins
    const r1 = 28;
    for (let i = 0; i < 6; i++) {
      const angle = (i * 60) * Math.PI / 180;
      list.push({
        id: `coin_${i}`,
        type: i % 2 === 0 ? 'white' : 'black',
        x: 300 + Math.cos(angle) * r1,
        y: 300 + Math.sin(angle) * r1,
        radius: 14,
        pocketed: false
      });
    }

    // Outer circle: 12 alternating coins
    const r2 = 56;
    for (let i = 0; i < 12; i++) {
      const angle = (i * 30 + 15) * Math.PI / 180;
      list.push({
        id: `coin_outer_${i}`,
        type: i % 2 === 0 ? 'black' : 'white',
        x: 300 + Math.cos(angle) * r2,
        y: 300 + Math.sin(angle) * r2,
        radius: 14,
        pocketed: false
      });
    }

    return list;
  }

  getCurrentPlayer() {
    return this.players[this.currentTurnIndex];
  }

  /**
   * Strike action with angle (degrees) and power (1-100), strikerX position on baseline
   */
  strike(userId, { strikerX, angle, power }) {
    const player = this.getCurrentPlayer();
    if (player.userId !== userId) {
      throw new Error("It's not your turn!");
    }

    strikerX = Math.max(160, Math.min(440, strikerX || 300));
    power = Math.max(10, Math.min(100, power || 50));
    const rad = (angle * Math.PI) / 180;

    // Real 2D Carrom Physics Simulation (600x600 board, baseline 483 / 117)
    const strikerY = player.side === 'white' ? 483 : 117;
    const speed = 10 + (power / 100) * 26;
    const striker = {
      x: strikerX,
      y: strikerY,
      vx: Math.cos(rad) * speed,
      vy: (player.side === 'white' ? -Math.sin(rad) : Math.sin(rad)) * speed,
      radius: 21,
      mass: 2.2
    };

    const activeCoins = this.coins.filter(c => !c.pocketed).map(c => ({
      ref: c,
      x: c.x,
      y: c.y,
      vx: 0,
      vy: 0,
      radius: c.radius || 14,
      mass: 1.0,
      pocketed: false
    }));

    const POCKETS = [
      { x: 45, y: 45 },
      { x: 555, y: 45 },
      { x: 45, y: 555 },
      { x: 555, y: 555 }
    ];
    const MIN_B = 46;
    const MAX_B = 554;
    const pocketedThisTurn = [];

    for (let tick = 0; tick < 55; tick++) {
      const bodies = [striker, ...activeCoins.filter(c => !c.pocketed)];

      // Move & apply friction + wall bounce
      for (const b of bodies) {
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.945;
        b.vy *= 0.945;

        if (b.x - b.radius < MIN_B) { b.x = MIN_B + b.radius; b.vx = Math.abs(b.vx) * 0.85; }
        if (b.x + b.radius > MAX_B) { b.x = MAX_B - b.radius; b.vx = -Math.abs(b.vx) * 0.85; }
        if (b.y - b.radius < MIN_B) { b.y = MIN_B + b.radius; b.vy = Math.abs(b.vy) * 0.85; }
        if (b.y + b.radius > MAX_B) { b.y = MAX_B - b.radius; b.vy = -Math.abs(b.vy) * 0.85; }
      }

      // Pairwise elastic collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.radius + b.radius;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const totalMass = a.mass + b.mass;
            a.x -= nx * overlap * (b.mass / totalMass);
            a.y -= ny * overlap * (b.mass / totalMass);
            b.x += nx * overlap * (a.mass / totalMass);
            b.y += ny * overlap * (a.mass / totalMass);

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const relVel = dvx * nx + dvy * ny;
            if (relVel > 0) {
              const restitution = 0.88;
              const impulse = (-(1 + restitution) * relVel) / (1 / a.mass + 1 / b.mass);
              a.vx += (impulse / a.mass) * nx;
              a.vy += (impulse / a.mass) * ny;
              b.vx -= (impulse / b.mass) * nx;
              b.vy -= (impulse / b.mass) * ny;
            }
          }
        }
      }

      // Check pocket captures
      for (const c of activeCoins) {
        if (c.pocketed) continue;
        for (const p of POCKETS) {
          if (Math.hypot(c.x - p.x, c.y - p.y) <= 32) {
            c.pocketed = true;
            c.ref.pocketed = true;
            pocketedThisTurn.push(c.ref);
            break;
          }
        }
      }

      // Early stop if all bodies settled
      if (bodies.every(b => Math.hypot(b.vx, b.vy) < 0.15)) break;
    }

    // Persist updated coin positions
    for (const c of activeCoins) {
      c.ref.x = +c.x.toFixed(1);
      c.ref.y = +c.y.toFixed(1);
    }

    let extraTurn = false;

    if (pocketedThisTurn.length > 0) {
      for (const pCoin of pocketedThisTurn) {
        if (pCoin.type === player.side) {
          player.score += 10;
          player.pocketedCount += 1;
          extraTurn = true;
          this.logs.unshift({
            text: `🎯 ${player.username} pocketed a ${player.side.toUpperCase()} coin! (+10 pts)`,
            time: new Date().toLocaleTimeString()
          });
        } else if (pCoin.type === 'queen') {
          player.score += 25;
          extraTurn = true;
          this.logs.unshift({
            text: `👑 ${player.username} pocketed the QUEEN! (+25 pts)`,
            time: new Date().toLocaleTimeString()
          });
        } else {
          // Pocketed opponent coin
          const opp = this.players.find(p => p.userId !== player.userId);
          opp.score += 10;
          opp.pocketedCount += 1;
          this.logs.unshift({
            text: `⚠️ ${player.username} accidentally pocketed ${opp.username}'s coin!`,
            time: new Date().toLocaleTimeString()
          });
        }
      }
    } else {
      this.logs.unshift({
        text: `${player.username} struck at power ${power}% (no pocket).`,
        time: new Date().toLocaleTimeString()
      });
    }

    // Check Win Condition: all 9 coins of a side pocketed
    const whiteLeft = this.coins.filter(c => !c.pocketed && c.type === 'white').length;
    const blackLeft = this.coins.filter(c => !c.pocketed && c.type === 'black').length;
    const winnerPlayer = whiteLeft === 0
      ? this.players.find(p => p.side === 'white')
      : blackLeft === 0
      ? this.players.find(p => p.side === 'black')
      : null;

    if (winnerPlayer) {
      this.winner = {
        userId: winnerPlayer.userId,
        username: winnerPlayer.username,
        side: winnerPlayer.side,
        score: winnerPlayer.score,
        reason: 'Clean board victory'
      };
      this.logs.unshift({
        text: `🏆 ${winnerPlayer.username} wins the Carrom Match with ${winnerPlayer.score} points!`,
        time: new Date().toLocaleTimeString()
      });
      return { success: true, gameOver: true, winner: this.winner, coins: this.coins, pocketedCount: pocketedThisTurn.length };
    }

    if (!extraTurn) {
      this.nextTurn();
    } else {
      this.turnDeadline = Date.now() + 25000;
    }

    return {
      success: true,
      gameOver: false,
      extraTurn,
      pocketed: pocketedThisTurn,
      pocketedCount: pocketedThisTurn.length,
      coins: this.coins,
      currentTurnUserId: this.getCurrentPlayer().userId
    };
  }

  nextTurn() {
    this.currentTurnIndex = (this.currentTurnIndex + 1) % this.players.length;
    this.turnDeadline = Date.now() + 25000;
  }

  handleTimeout() {
    const player = this.getCurrentPlayer();
    player.skipCount = (player.skipCount || 0) + 1;
    this.logs.unshift({
      text: `⏱️ ${player.username} timed out (Timeout ${player.skipCount}/3).`,
      time: new Date().toLocaleTimeString()
    });

    if (player.skipCount >= 3) {
      const opp = this.players.find(p => p.userId !== player.userId);
      this.winner = {
        userId: opp.userId,
        username: opp.username,
        side: opp.side,
        reason: `${player.username} forfeited due to 3 consecutive timeouts.`
      };
      return { forfeit: true, winner: this.winner };
    }

    this.nextTurn();
    return { forfeit: false };
  }

  getState() {
    return {
      gameType: 'carrom',
      coins: this.coins,
      players: this.players,
      currentTurnIndex: this.currentTurnIndex,
      currentTurnUserId: this.getCurrentPlayer().userId,
      winner: this.winner,
      logs: this.logs.slice(0, 15),
      turnDeadline: this.turnDeadline
    };
  }
}

module.exports = CarromEngine;
