/**
 * JILI Super Ace 5x4 Cascading Slot Engine
 * Supports:
 * - 5x4 grid (1024 ways left-to-right)
 * - Golden Cards on reels 2, 3, 4 (cols 1, 2, 3) that transform into WILD on win
 * - Combo Multipliers: x1 -> x2 -> x3 -> x5 (Normal) | x2 -> x4 -> x6 -> x10 (Free Spins)
 * - 3+ Scatters trigger 10 Free Spins
 * - Admin-controlled Win % per 100 Tk played (RTP calibration)
 */

const SYMBOLS = ['A', 'K', 'Q', 'J', 'SPADE', 'HEART', 'DIAMOND', 'CLUB'];
const WEIGHTS = {
  A: 7,
  K: 9,
  Q: 11,
  J: 13,
  SPADE: 15,
  HEART: 16,
  DIAMOND: 17,
  CLUB: 18
};

// Base payout multipliers (for 1x bet) for 3, 4, 5 of a kind
const PAYTABLE = {
  A: { 3: 0.8, 4: 2.0, 5: 5.0 },
  K: { 3: 0.6, 4: 1.5, 5: 3.5 },
  Q: { 3: 0.5, 4: 1.2, 5: 2.8 },
  J: { 3: 0.4, 4: 1.0, 5: 2.2 },
  SPADE: { 3: 0.25, 4: 0.6, 5: 1.5 },
  HEART: { 3: 0.25, 4: 0.6, 5: 1.5 },
  DIAMOND: { 3: 0.15, 4: 0.4, 5: 1.0 },
  CLUB: { 3: 0.15, 4: 0.4, 5: 1.0 }
};

const NORMAL_MULTS = [1, 2, 3, 5];
const FREE_MULTS = [2, 4, 6, 10];

function pickWeightedSymbol(allowScatter = true) {
  if (allowScatter && Math.random() < 0.035) {
    return 'SCATTER';
  }
  const total = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const sym of SYMBOLS) {
    r -= WEIGHTS[sym];
    if (r <= 0) return sym;
  }
  return 'CLUB';
}

function createCell(col, symbol = null, forceGold = false) {
  const sym = symbol || pickWeightedSymbol(true);
  const canGold = col >= 1 && col <= 3 && sym !== 'SCATTER' && sym !== 'WILD';
  const isGold = canGold && (forceGold || Math.random() < 0.22);
  return {
    id: `${col}-${Math.random().toString(36).slice(2, 9)}`,
    symbol: sym,
    isGold,
    isWild: sym === 'WILD'
  };
}

function generateRandomGrid() {
  const grid = [];
  for (let col = 0; col < 5; col++) {
    const column = [];
    let scatterInCol = false;
    for (let row = 0; row < 4; row++) {
      let cell = createCell(col);
      if (cell.symbol === 'SCATTER') {
        if (scatterInCol) {
          cell = createCell(col, pickWeightedSymbol(false));
        } else {
          scatterInCol = true;
        }
      }
      column.push(cell);
    }
    grid.push(column);
  }
  return grid;
}

function evaluateGrid(grid, betAmount, comboIndex, isFreeSpin) {
  const multList = isFreeSpin ? FREE_MULTS : NORMAL_MULTS;
  const multiplier = multList[Math.min(comboIndex, multList.length - 1)];

  const winningPositions = new Set(); // "col,row"
  const wins = [];
  let stepWin = 0;

  // Check each regular symbol left-to-right
  for (const targetSym of SYMBOLS) {
    const reelMatches = [];
    for (let col = 0; col < 5; col++) {
      const matchingRows = [];
      for (let row = 0; row < 4; row++) {
        const cell = grid[col][row];
        if (cell.symbol === targetSym || cell.symbol === 'WILD') {
          matchingRows.push(row);
        }
      }
      if (matchingRows.length > 0) {
        reelMatches.push({ col, rows: matchingRows });
      } else {
        break;
      }
    }

    if (reelMatches.length >= 3) {
      const len = reelMatches.length;
      const ways = reelMatches.reduce((acc, m) => acc * m.rows.length, 1);
      const basePay = PAYTABLE[targetSym][len] || 0;
      const winAmount = +(basePay * ways * betAmount * multiplier).toFixed(2);

      if (winAmount > 0) {
        stepWin += winAmount;
        wins.push({
          symbol: targetSym,
          count: len,
          ways,
          multiplier,
          amount: winAmount
        });
        reelMatches.forEach((m) => {
          m.rows.forEach((r) => winningPositions.add(`${m.col},${r}`));
        });
      }
    }
  }

  return {
    stepWin: +stepWin.toFixed(2),
    multiplier,
    wins,
    winningPositions: Array.from(winningPositions).map((k) => {
      const [c, r] = k.split(',').map(Number);
      return { col: c, row: r };
    })
  };
}

function applyCascade(grid, winningPositions) {
  const winSet = new Set(winningPositions.map((p) => `${p.col},${p.row}`));
  const goldToWild = [];
  const nextGrid = [];

  for (let col = 0; col < 5; col++) {
    const survivors = [];
    for (let row = 0; row < 4; row++) {
      const cell = grid[col][row];
      if (winSet.has(`${col},${row}`)) {
        if (cell.isGold) {
          // Golden card transforms into WILD and stays!
          const wildCell = {
            id: `${col}-w-${Math.random().toString(36).slice(2, 8)}`,
            symbol: 'WILD',
            isGold: false,
            isWild: true,
            transformedFromGold: true
          };
          survivors.push(wildCell);
          goldToWild.push({ col, row });
        }
        // Normal winning cards are removed
      } else {
        survivors.push(cell);
      }
    }

    // Fill missing cells at the top
    const needed = 4 - survivors.length;
    const newCells = [];
    for (let i = 0; i < needed; i++) {
      newCells.push(createCell(col, pickWeightedSymbol(false)));
    }
    nextGrid.push([...newCells, ...survivors]);
  }

  return { nextGrid, goldToWild };
}

function runFullSpinSimulation(initialGrid, betAmount, isFreeSpin) {
  let currentGrid = initialGrid.map((col) => col.map((c) => ({ ...c })));
  const cascades = [];
  let totalWin = 0;
  let comboIndex = 0;
  let maxMultiplier = isFreeSpin ? FREE_MULTS[0] : NORMAL_MULTS[0];

  while (comboIndex < 8) {
    const evalRes = evaluateGrid(currentGrid, betAmount, comboIndex, isFreeSpin);
    if (evalRes.stepWin <= 0 || evalRes.winningPositions.length === 0) {
      break;
    }

    totalWin += evalRes.stepWin;
    maxMultiplier = Math.max(maxMultiplier, evalRes.multiplier);

    const { nextGrid, goldToWild } = applyCascade(currentGrid, evalRes.winningPositions);

    cascades.push({
      gridBefore: currentGrid,
      winningPositions: evalRes.winningPositions,
      wins: evalRes.wins,
      stepWin: evalRes.stepWin,
      multiplier: evalRes.multiplier,
      goldToWild,
      gridAfter: nextGrid
    });

    currentGrid = nextGrid;
    comboIndex++;
  }

  // Count scatters on final settled grid
  let scatterCount = 0;
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 4; row++) {
      if (currentGrid[col][row].symbol === 'SCATTER') scatterCount++;
    }
  }

  const freeSpinsWon = scatterCount >= 3 ? (isFreeSpin ? 5 : 10) : 0;

  return {
    initialGrid,
    finalGrid: currentGrid,
    cascades,
    totalWin: +totalWin.toFixed(2),
    maxMultiplier,
    scatterCount,
    freeSpinsWon
  };
}

/**
 * Generates a losing 5x4 grid with 0 payout (natural looking, keeps scatters < 3)
 */
function generateLosingGrid() {
  const grid = generateRandomGrid();
  // Ensure col 2 does not match col 0 & col 1
  const col0Syms = new Set(grid[0].map((c) => c.symbol));
  const col1Syms = new Set(grid[1].map((c) => c.symbol));
  const overlap = new Set([...col0Syms].filter((s) => col1Syms.has(s) || col1Syms.has('WILD')));

  if (overlap.size > 0) {
    for (let row = 0; row < 4; row++) {
      if (overlap.has(grid[2][row].symbol) || grid[2][row].symbol === 'WILD') {
        const safeSym = SYMBOLS.find((s) => !col0Syms.has(s) && !col1Syms.has(s)) || 'CLUB';
        grid[2][row] = createCell(2, safeSym);
      }
    }
  }

  // Ensure scatter count < 3
  let scatters = 0;
  for (let c = 0; c < 5; c++) {
    for (let r = 0; r < 4; r++) {
      if (grid[c][r].symbol === 'SCATTER') {
        scatters++;
        if (scatters >= 3) {
          grid[c][r] = createCell(c, 'DIAMOND');
        }
      }
    }
  }
  return grid;
}

/**
 * Generates a winning grid targeting a specific multiplier range
 */
function generateWinningGrid(preferHigh = false, includeGold = true) {
  const grid = generateRandomGrid();
  const symPool = preferHigh ? ['A', 'K', 'Q', 'J'] : ['CLUB', 'DIAMOND', 'HEART', 'SPADE', 'J', 'Q'];
  const sym = symPool[Math.floor(Math.random() * symPool.length)];
  const len = preferHigh ? (Math.random() < 0.45 ? 4 : 3) : 3;

  for (let col = 0; col < len; col++) {
    const row = Math.floor(Math.random() * 4);
    const makeGold = includeGold && col === 1 && Math.random() < 0.55;
    grid[col][row] = createCell(col, sym, makeGold);
  }
  return grid;
}

/**
 * Main Spin Entrypoint with Admin Win % (RTP) Budget Enforcement per 100 Tk Cycle
 * Example: User bets 10 Tk x 10 spins = 100 Tk. If Admin sets 40%, user wins ~40 Tk across 2-3 spins.
 * @param {number} betAmount
 * @param {number} adminWinPercent (5 to 98, e.g. 40 means 40 Tk won per 100 Tk played)
 * @param {boolean} isFreeSpin
 * @param {object} userStats { totalBet, totalWon }
 */
function spinSuperAce(betAmount, adminWinPercent = 40, isFreeSpin = false, userStats = { totalBet: 0, totalWon: 0 }) {
  const rtp = Math.min(0.98, Math.max(0.05, adminWinPercent / 100));

  // Calculate user's remaining win budget based on total wagered + current bet
  const newTotalBet = (userStats.totalBet || 0) + (isFreeSpin ? 0 : betAmount);
  const currentWon = userStats.totalWon || 0;
  const allowedTotalWon = newTotalBet * rtp;
  const remainingBudget = allowedTotalWon - currentWon;

  // Target ~2-3 wins per 10 spins (25% - 30% hit rate)
  // If user has built up budget in this 100 Tk cycle, boost chance to deliver their 2-3 wins
  const budgetRatio = betAmount > 0 ? remainingBudget / betAmount : 0;
  let winProb = 0.28; // ~2.8 wins per 10 spins
  if (budgetRatio >= 1.2) winProb = 0.55;
  if (budgetRatio >= 2.0) winProb = 0.88;
  if (remainingBudget <= betAmount * 0.15) winProb = 0.0; // Budget exhausted for this cycle

  const shouldWin = isFreeSpin ? (remainingBudget > 0 && Math.random() < 0.55) : (Math.random() < winProb);

  if (!shouldWin || remainingBudget <= 0) {
    const losingGrid = generateLosingGrid();
    return runFullSpinSimulation(losingGrid, betAmount, isFreeSpin);
  }

  // Split remaining budget across 2-3 wins (e.g. each win is ~35% to 60% of remaining budget, or at least 0.3x bet)
  const maxAllowedThisSpin = Math.max(0.2 * betAmount, Math.min(remainingBudget * 1.15, remainingBudget + betAmount * 0.25));
  const desiredWin = Math.min(
    maxAllowedThisSpin,
    Math.max(0.35 * betAmount, remainingBudget * (0.35 + Math.random() * 0.35))
  );

  let bestResult = null;
  let bestDist = Infinity;

  for (let attempt = 0; attempt < 24; attempt++) {
    const preferHigh = desiredWin >= betAmount * 1.5;
    const candGrid = generateWinningGrid(preferHigh, true);
    const sim = runFullSpinSimulation(candGrid, betAmount, isFreeSpin);
    if (sim.totalWin <= 0) continue;

    // Never exceed the admin-controlled cycle budget by too much
    if (sim.totalWin > maxAllowedThisSpin * 1.25 && attempt < 20) continue;

    const dist = Math.abs(sim.totalWin - desiredWin);
    if (dist < bestDist) {
      bestDist = dist;
      bestResult = sim;
    }
    if (dist <= desiredWin * 0.25) {
      return sim;
    }
  }

  if (bestResult && bestResult.totalWin <= maxAllowedThisSpin * 1.35) {
    return bestResult;
  }

  // If all random cascades overshot, return a losing board so budget stays strictly within Admin's %
  const safeLosingGrid = generateLosingGrid();
  return runFullSpinSimulation(safeLosingGrid, betAmount, isFreeSpin);
}

module.exports = {
  spinSuperAce,
  SYMBOLS,
  NORMAL_MULTS,
  FREE_MULTS
};
