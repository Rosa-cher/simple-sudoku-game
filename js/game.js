/**
 * 游戏状态与棋盘 DOM（vanilla，供 AI 演示页使用）
 * 暴露全局 game：getGrid / guess / applySolveStep / render
 */
(function () {
  'use strict';

  const SIZE = 9;
  const BOX = 3;

  /**
   * 由同一完整解挖空生成：保留 30 个已知数，51 个空格，唯一解且 AI 可逐步求解。
   */
  const DEFAULT_PUZZLE = [
    [1, 0, 0, 0, 5, 6, 7, 0, 0],
    [4, 0, 0, 0, 8, 0, 0, 2, 3],
    [0, 0, 9, 0, 2, 0, 4, 5, 0],
    [2, 0, 0, 0, 6, 0, 0, 0, 0],
    [0, 6, 7, 0, 9, 0, 0, 0, 4],
    [0, 0, 0, 2, 0, 4, 5, 0, 0],
    [0, 0, 0, 6, 0, 8, 0, 0, 2],
    [0, 0, 8, 0, 1, 0, 3, 0, 0],
    [0, 0, 2, 0, 0, 0, 6, 7, 0],
  ];

  function cloneGrid(grid) {
    return grid.map((row) => row.slice());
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

  function createSudoku(initialGrid) {
    const grid = cloneGrid(initialGrid);
    const givens = cloneGrid(initialGrid);

    return {
      grid,
      givens,

      getGrid() {
        return cloneGrid(grid);
      },

      isGiven(row, col) {
        return givens[row][col] !== 0;
      },

      setValue(row, col, value, options) {
        const { allowGiven = false, skipValidation = false } = options || {};
        if (!allowGiven && givens[row][col] !== 0) return false;
        if (value < 0 || value > 9) return false;
        if (value !== 0 && !skipValidation && !isValidMove(grid, row, col, value)) {
          return false;
        }
        grid[row][col] = value;
        return true;
      },
    };
  }

  let sudoku = createSudoku(DEFAULT_PUZZLE);
  let selectedRow = -1;
  let selectedCol = -1;

  function parseGuessArgs(a, b, c) {
    if (typeof a === 'object' && a !== null) {
      return { row: a.row, col: a.col, value: a.value };
    }
    return { row: a, col: b, value: c };
  }

  function renderBoard() {
    const boardEl = document.getElementById('sudoku-board');
    if (!boardEl) return;

    boardEl.innerHTML = '';
    const grid = sudoku.getGrid();

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.id = `cell-${r}-${c}`;

        const value = grid[r][c];
        const isGiven = sudoku.isGiven(r, c);

        if (value !== 0) {
          cell.textContent = String(value);
          cell.dataset.value = String(value);
        } else {
          cell.textContent = '';
          cell.dataset.value = '0';
        }

        if (isGiven) cell.classList.add('cell--given');
        if (r === selectedRow && c === selectedCol) cell.classList.add('cell--selected');
        if (c % BOX === BOX - 1 && c < SIZE - 1) cell.classList.add('cell--border-right');
        if (r % BOX === BOX - 1 && r < SIZE - 1) cell.classList.add('cell--border-bottom');

        cell.addEventListener('click', () => {
          selectedRow = r;
          selectedCol = c;
          renderBoard();
        });

        boardEl.appendChild(cell);
      }
    }
  }

  function renderNumberPad() {
    const padEl = document.getElementById('number-pad');
    if (!padEl) return;

    padEl.innerHTML = '';

    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-btn';
      btn.textContent = String(n);
      btn.dataset.digit = String(n);
      btn.addEventListener('click', () => {
        if (selectedRow < 0 || selectedCol < 0) return;
        game.guess(selectedRow, selectedCol, n);
      });
      padEl.appendChild(btn);
    }

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'num-btn num-btn--clear';
    clearBtn.textContent = '清除';
    clearBtn.addEventListener('click', () => {
      if (selectedRow < 0 || selectedCol < 0) return;
      game.guess(selectedRow, selectedCol, 0);
    });
    padEl.appendChild(clearBtn);
  }

  const game = {
    getGrid() {
      return sudoku.getGrid();
    },

    guess(rowOrMove, col, value) {
      const move = parseGuessArgs(rowOrMove, col, value);
      const { row, col: c, value: v } = move;
      if (row < 0 || row >= SIZE || c < 0 || c >= SIZE) return false;
      if (v === 0) {
        if (sudoku.isGiven(row, c)) return false;
        sudoku.setValue(row, c, 0, { allowGiven: false, skipValidation: true });
        renderBoard();
        return true;
      }
      const ok = sudoku.setValue(row, c, v);
      if (ok) renderBoard();
      return ok;
    },

    setCell(row, col, value) {
      return this.guess(row, col, value);
    },

    /** AI 逐步求解填格：不校验冲突（由求解器保证），可覆盖玩家已填格 */
    applySolveStep(row, col, value) {
      if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) return false;
      if (sudoku.isGiven(row, col)) return false;
      sudoku.setValue(row, col, value, { allowGiven: false, skipValidation: true });
      renderBoard();
      return true;
    },

    render() {
      renderBoard();
    },

    reset() {
      if (window.uiAI && typeof window.uiAI.stopSolver === 'function') {
        window.uiAI.stopSolver({ silent: true });
      }
      sudoku = createSudoku(DEFAULT_PUZZLE);
      selectedRow = -1;
      selectedCol = -1;
      renderBoard();
    },

    newGame(puzzle) {
      if (window.uiAI && typeof window.uiAI.stopSolver === 'function') {
        window.uiAI.stopSolver({ silent: true });
      }
      sudoku = createSudoku(puzzle || DEFAULT_PUZZLE);
      selectedRow = -1;
      selectedCol = -1;
      renderBoard();
    },
  };

  function init() {
    renderBoard();
    renderNumberPad();

    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => game.reset());
    }
  }

  window.game = game;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
