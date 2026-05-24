/**
 * AI 服务模块 – 智能提示与逐步求解
 */
(function (global) {
  'use strict';

  const SIZE = 9;
  const BOX = 3;
  const INTERNAL_STEP_GUARD = 5000;

  function isValidGrid(grid) {
    return grid && Array.isArray(grid) && grid.length === SIZE
      && grid.every((row) => Array.isArray(row) && row.length === SIZE);
  }

  function cloneGrid(grid) {
    return grid.map((row) => row.slice());
  }

  function hasEmptyCell(grid) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) return true;
      }
    }
    return false;
  }

  function isValidMove(grid, row, col, value) {
    for (let c = 0; c < SIZE; c++) {
      if (c !== col && grid[row][c] === value) return false;
    }
    for (let r = 0; r < SIZE; r++) {
      if (r !== row && grid[r][col] === value) return false;
    }
    const boxRow = Math.floor(row / BOX) * BOX;
    const boxCol = Math.floor(col / BOX) * BOX;
    for (let r = 0; r < BOX; r++) {
      for (let c = 0; c < BOX; c++) {
        const rr = boxRow + r;
        const cc = boxCol + c;
        if (rr !== row && cc !== col && grid[rr][cc] === value) return false;
      }
    }
    return true;
  }

  function getCandidates(grid, row, col) {
    if (!isValidGrid(grid)) return [];
    if (grid[row][col] !== 0) return [];

    const candidates = [];
    for (let v = 1; v <= 9; v++) {
      if (isValidMove(grid, row, col, v)) candidates.push(v);
    }
    return candidates;
  }

  /** 盘面是否存在冲突（已填数字违反规则） */
  function hasConflict(grid) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = grid[r][c];
        if (v !== 0 && !isValidMove(grid, r, c, v)) return true;
      }
    }
    return false;
  }

  function findEmptyMRV(grid) {
    let best = null;
    let minLen = 10;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] !== 0) continue;
        const cands = getCandidates(grid, r, c);
        if (cands.length < minLen) {
          minLen = cands.length;
          best = [r, c];
          if (minLen === 0) return best;
        }
      }
    }
    return best;
  }

  function missingDigitsInUnit(grid, cells) {
    const present = new Set();
    for (const [r, c] of cells) {
      const v = grid[r][c];
      if (v !== 0) present.add(v);
    }
    const missing = [];
    for (let d = 1; d <= 9; d++) {
      if (!present.has(d)) missing.push(d);
    }
    return missing;
  }

  function findUniqueFillInUnit(grid) {
    for (let r = 0; r < SIZE; r++) {
      const empties = [];
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) empties.push([r, c]);
      }
      if (empties.length === 1) {
        const [row, col] = empties[0];
        const cells = [];
        for (let c = 0; c < SIZE; c++) cells.push([r, c]);
        for (const value of missingDigitsInUnit(grid, cells)) {
          if (isValidMove(grid, row, col, value)) {
            return {
              row, col, value,
              explanation: `第 ${row + 1} 行只剩一个空格（第 ${col + 1} 列）。该行已包含 1–9 中除 ${value} 外的所有数字，因此该格应填入 ${value}。`,
            };
          }
        }
      }
    }

    for (let c = 0; c < SIZE; c++) {
      const empties = [];
      for (let r = 0; r < SIZE; r++) {
        if (grid[r][c] === 0) empties.push([r, c]);
      }
      if (empties.length === 1) {
        const [row, col] = empties[0];
        const cells = [];
        for (let r = 0; r < SIZE; r++) cells.push([r, c]);
        for (const value of missingDigitsInUnit(grid, cells)) {
          if (isValidMove(grid, row, col, value)) {
            return {
              row, col, value,
              explanation: `第 ${col + 1} 列只剩一个空格（第 ${row + 1} 行）。该列已包含 1–9 中除 ${value} 外的所有数字，因此该格应填入 ${value}。`,
            };
          }
        }
      }
    }

    for (let br = 0; br < SIZE; br += BOX) {
      for (let bc = 0; bc < SIZE; bc += BOX) {
        const empties = [];
        const cells = [];
        for (let r = br; r < br + BOX; r++) {
          for (let c = bc; c < bc + BOX; c++) {
            cells.push([r, c]);
            if (grid[r][c] === 0) empties.push([r, c]);
          }
        }
        if (empties.length === 1) {
          const [row, col] = empties[0];
          for (const value of missingDigitsInUnit(grid, cells)) {
            if (isValidMove(grid, row, col, value)) {
              return {
                row, col, value,
                explanation: `第 ${Math.floor(row / BOX) + 1} 宫只剩一格（第 ${row + 1} 行、第 ${col + 1} 列），应填入 ${value}。`,
              };
            }
          }
        }
      }
    }
    return null;
  }

  function findNakedSingle(grid) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] !== 0) continue;
        const candidates = getCandidates(grid, r, c);
        if (candidates.length === 1) {
          const value = candidates[0];
          return {
            row: r, col: c, value,
            explanation: `第 ${r + 1} 行、第 ${c + 1} 列：只有 ${value} 一个合法候选数（唯余法）。`,
          };
        }
      }
    }
    return null;
  }

  function getAIHint(grid) {
    if (!isValidGrid(grid)) return null;
    if (!hasEmptyCell(grid)) return null;
    return findUniqueFillInUnit(grid) || findNakedSingle(grid) || null;
  }

  function buildStepReason(row, col, value, candidates, attemptIndex) {
    if (candidates.length === 1) {
      return `第 ${row + 1} 行第 ${col + 1} 列仅有唯一候选 ${value}，填入该数。`;
    }
    return `回溯求解：在第 ${row + 1} 行第 ${col + 1} 列尝试填入 ${value}（候选 ${attemptIndex + 1}/${candidates.length}）。`;
  }

  /**
   * 增量回溯求解器：每次 nextStep() 前进一步（填一格）
   */
  function StepSolver(sourceGrid) {
    this.grid = cloneGrid(sourceGrid);
    this.stack = [];
    this.stopped = false;
    this.done = false;
    this.failed = false;
    this.initialInvalid = hasConflict(this.grid);
  }

  StepSolver.prototype.stop = function stop() {
    this.stopped = true;
  };

  StepSolver.prototype.nextStep = function nextStep() {
    if (this.stopped) return { status: 'stopped' };
    if (this.done) return { status: 'complete' };
    if (this.failed) return { status: 'error', message: '盘面无解' };

    if (this.initialInvalid) {
      this.failed = true;
      return { status: 'error', message: '当前盘面存在冲突，无法求解' };
    }

    let guard = 0;

    while (guard++ < INTERNAL_STEP_GUARD) {
      if (!hasEmptyCell(this.grid)) {
        this.done = true;
        return { status: 'complete' };
      }

      const pos = findEmptyMRV(this.grid);
      if (!pos) {
        this.done = true;
        return { status: 'complete' };
      }

      const [r, c] = pos;
      let frame = this.stack[this.stack.length - 1];

      if (!frame || frame.r !== r || frame.c !== c) {
        const values = getCandidates(this.grid, r, c);
        if (values.length === 0) {
          if (!this._backtrack()) {
            this.failed = true;
            return { status: 'error', message: '盘面无解' };
          }
          continue;
        }
        this.stack.push({ r, c, values, i: 0 });
        frame = this.stack[this.stack.length - 1];
      }

      if (frame.i >= frame.values.length) {
        if (!this._backtrack()) {
          this.failed = true;
          return { status: 'error', message: '盘面无解' };
        }
        continue;
      }

      const value = frame.values[frame.i];
      const attemptIndex = frame.i;
      this.grid[r][c] = value;

      return {
        status: 'step',
        row: r,
        col: c,
        value,
        reason: buildStepReason(r, c, value, frame.values, attemptIndex),
        grid: cloneGrid(this.grid),
      };
    }

    this.failed = true;
    return { status: 'error', message: '求解步数超出限制' };
  };

  StepSolver.prototype._backtrack = function _backtrack() {
    while (this.stack.length > 0) {
      const frame = this.stack[this.stack.length - 1];
      this.grid[frame.r][frame.c] = 0;
      frame.i += 1;

      if (frame.i < frame.values.length) {
        return true;
      }

      this.stack.pop();
    }
    return false;
  };

  /**
   * 启动逐步求解，返回控制器（由 UI 定时调用 next()）
   * @returns {{ next: Function, stop: Function, getGrid: Function }}
   */
  function solveStepByStep(grid, onStep, onComplete, onError) {
    if (!isValidGrid(grid)) {
      if (typeof onError === 'function') {
        onError('无效的 9×9 盘面');
      }
      return { next() {}, stop() {}, getGrid() { return []; } };
    }

    const solver = new StepSolver(grid);
    let finished = false;

    function finish(status, message) {
      if (finished) return;
      finished = true;
      if (status === 'complete' && typeof onComplete === 'function') onComplete();
      if (status === 'error' && typeof onError === 'function') onError(message || '盘面无解');
    }

    return {
      next() {
        if (finished || solver.stopped) return;

        const result = solver.nextStep();

        switch (result.status) {
          case 'step':
            if (typeof onStep === 'function') {
              onStep({
                row: result.row,
                col: result.col,
                value: result.value,
                reason: result.reason,
              });
            }
            break;
          case 'complete':
            finish('complete');
            break;
          case 'error':
            finish('error', result.message);
            break;
          case 'stopped':
            break;
          default:
            break;
        }
      },

      stop() {
        solver.stop();
      },

      getGrid() {
        return cloneGrid(solver.grid);
      },
    };
  }

  global.aiService = {
    getAIHint,
    getCandidates,
    solveStepByStep,
  };
})(typeof window !== 'undefined' ? window : globalThis);
