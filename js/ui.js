/**
 * DOM 交互 – AI 提示与逐步求解
 * 依赖：game.js、js/ai/aiService.js
 */

(function () {
  'use strict';

  const AI_HINT_CELL_CLASS = 'ai-hint-highlight';
  const AI_SOLVE_CELL_CLASS = 'ai-solve-highlight';
  const AI_PANEL_VISIBLE_CLASS = 'ai-hint-panel--visible';
  const SOLVE_INTERVAL_MS = 500;

  /** 全局：AI 逐步求解的 setInterval 句柄（供调试与阶段3验收） */
  let solverInterval = null;
  /** @type {{ next: Function, stop: Function }|null} */
  let activeSolver = null;

  function setSolverInterval(id) {
    solverInterval = id;
    window.solverInterval = id;
  }

  function getCurrentGrid() {
    if (typeof game !== 'undefined') {
      if (typeof game.getGrid === 'function') {
        return game.getGrid();
      }
      if (typeof game.getSudoku === 'function') {
        const sudoku = game.getSudoku();
        if (sudoku && typeof sudoku.getGrid === 'function') {
          return sudoku.getGrid();
        }
      }
    }
    console.warn('[ui] game.getGrid() unavailable — 请确认已加载 js/game.js');
    return null;
  }

  function getCellElement(row, col) {
    return (
      document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`)
      || document.querySelector(`[data-row="${row}"][data-col="${col}"]`)
      || document.getElementById(`cell-${row}-${col}`)
    );
  }

  function clearAIHighlight() {
    document.querySelectorAll(`.${AI_HINT_CELL_CLASS}`).forEach((el) => {
      el.classList.remove(AI_HINT_CELL_CLASS);
    });
    document.querySelectorAll(`.${AI_SOLVE_CELL_CLASS}`).forEach((el) => {
      el.classList.remove(AI_SOLVE_CELL_CLASS);
    });
  }

  function highlightSolveCell(row, col) {
    document.querySelectorAll(`.${AI_SOLVE_CELL_CLASS}`).forEach((el) => {
      el.classList.remove(AI_SOLVE_CELL_CLASS);
    });
    const cell = getCellElement(row, col);
    if (cell) {
      cell.classList.add(AI_SOLVE_CELL_CLASS);
      cell.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  function highlightAICell(row, col) {
    clearAIHighlight();
    const cell = getCellElement(row, col);
    if (cell) {
      cell.classList.add(AI_HINT_CELL_CLASS);
      cell.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  function ensureAIMessagePanel() {
    let panel = document.getElementById('aiHintPanel');
    if (panel) return panel;

    panel = document.createElement('aside');
    panel.id = 'aiHintPanel';
    panel.className = 'ai-hint-panel';
    panel.setAttribute('role', 'status');
    panel.setAttribute('aria-live', 'polite');
    panel.innerHTML = `
      <header class="ai-hint-panel__header">
        <span class="ai-hint-panel__title">🤖 AI</span>
        <button type="button" class="ai-hint-panel__close" aria-label="关闭">×</button>
      </header>
      <p class="ai-hint-panel__position"></p>
      <p class="ai-hint-panel__text"></p>
    `;
    document.body.appendChild(panel);

    panel.querySelector('.ai-hint-panel__close').addEventListener('click', () => {
      if (solverInterval) return;
      hideAIMessage();
      clearAIHighlight();
    });

    return panel;
  }

  function showAIMessage(hint, title) {
    const panel = ensureAIMessagePanel();
    const titleEl = panel.querySelector('.ai-hint-panel__title');
    const posEl = panel.querySelector('.ai-hint-panel__position');
    const textEl = panel.querySelector('.ai-hint-panel__text');

    if (title) titleEl.textContent = title;

    if (hint && hint.row >= 0 && hint.col >= 0 && hint.value) {
      posEl.textContent = `第 ${hint.row + 1} 行，第 ${hint.col + 1} 列 → ${hint.value}`;
      textEl.textContent = hint.explanation || hint.reason || '';
    } else {
      posEl.textContent = '';
      textEl.textContent = (hint && (hint.explanation || hint.reason))
        ? (hint.explanation || hint.reason)
        : (hint && hint.message) || '—';
    }

    panel.classList.add(AI_PANEL_VISIBLE_CLASS);
  }

  function hideAIMessage() {
    const panel = document.getElementById('aiHintPanel');
    if (panel) panel.classList.remove(AI_PANEL_VISIBLE_CLASS);
  }

  function setSolveControlsRunning(running) {
    const aiSolveBtn = document.getElementById('aiSolveBtn');
    const aiStopBtn = document.getElementById('aiStopBtn');
    const aiHintBtn = document.getElementById('aiHintBtn');

    if (aiSolveBtn) aiSolveBtn.disabled = running;
    if (aiStopBtn) aiStopBtn.disabled = !running;
    if (aiHintBtn) aiHintBtn.disabled = running;

    document.body.classList.toggle('ai-solving', running);
  }

  function setInputDisabled(disabled) {
    const selectors = [
      '.num-btn',
      '.digit-btn',
      '[data-digit]',
      '#number-pad button',
      '.controls button:not(#aiStopBtn)',
      'input.cell-input',
    ];

    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (el.id === 'aiStopBtn') return;
        el.disabled = disabled;
      });
    });
  }

  function applyStepToBoard(step) {
    if (typeof game !== 'undefined') {
      if (typeof game.applySolveStep === 'function') {
        game.applySolveStep(step.row, step.col, step.value);
        return;
      }
      if (typeof game.guess === 'function') {
        game.guess(step.row, step.col, step.value);
        return;
      }
      if (typeof game.setCell === 'function') {
        game.setCell(step.row, step.col, step.value);
        return;
      }
    }

    const cell = getCellElement(step.row, step.col);
    if (cell) {
      cell.textContent = String(step.value);
      cell.setAttribute('data-value', String(step.value));
    }
  }

  function stopSolver(options) {
    const { silent = false, message = null } = options || {};

    if (solverInterval !== null) {
      clearInterval(solverInterval);
      setSolverInterval(null);
    }

    if (activeSolver) {
      activeSolver.stop();
      activeSolver = null;
    }

    setSolveControlsRunning(false);
    setInputDisabled(false);
    clearAIHighlight();

    if (!silent && message) {
      showAIMessage({ reason: message }, '⚡ AI 逐步求解');
    }
  }

  function onSolveStep(step) {
    applyStepToBoard(step);
    highlightSolveCell(step.row, step.col);
    showAIMessage(
      { row: step.row, col: step.col, value: step.value, reason: step.reason },
      '⚡ AI 逐步求解'
    );
    console.log('[AI Solve Step]', step);
  }

  function onSolveComplete() {
    stopSolver({ silent: true });
    showAIMessage({ reason: '求解完成！' }, '⚡ AI 逐步求解');
    console.log('[AI Solve] complete');
  }

  function onSolveError(message) {
    stopSolver({ silent: true });
    showAIMessage({ reason: message || '盘面无解' }, '⚡ AI 逐步求解');
    console.warn('[AI Solve] error', message);
  }

  function handleAISolve() {
    if (solverInterval !== null) return;

    const grid = getCurrentGrid();
    if (!grid) {
      showAIMessage({ reason: '无法获取当前盘面。' }, '⚡ AI 逐步求解');
      return;
    }

    if (!window.aiService || typeof window.aiService.solveStepByStep !== 'function') {
      showAIMessage({ reason: 'AI 服务未加载。' }, '⚡ AI 逐步求解');
      return;
    }

    stopSolver({ silent: true });

    activeSolver = window.aiService.solveStepByStep(
      grid,
      onSolveStep,
      onSolveComplete,
      onSolveError
    );

    setSolveControlsRunning(true);
    setInputDisabled(true);
    showAIMessage({ reason: '正在逐步求解…' }, '⚡ AI 逐步求解');

    setSolverInterval(window.setInterval(() => {
      if (!activeSolver) {
        stopSolver({ silent: true });
        return;
      }
      activeSolver.next();
    }, SOLVE_INTERVAL_MS));

    activeSolver.next();
  }

  function handleAIStop() {
    stopSolver({ message: '已停止 AI 求解。' });
    console.log('[AI Solve] stopped by user');
  }

  function handleAIHint() {
    if (solverInterval !== null) return;

    const grid = getCurrentGrid();
    if (!grid) {
      showAIMessage({ explanation: '无法获取当前盘面。' });
      return;
    }

    const hint = window.aiService.getAIHint(grid);
    console.log('[AI Hint]', hint);

    if (hint) {
      highlightAICell(hint.row, hint.col);
      showAIMessage(hint, '🤖 AI 智能提示');
    } else {
      clearAIHighlight();
      showAIMessage({
        explanation: '当前盘面已满、存在冲突，或需要更高级技巧才能继续。',
      }, '🤖 AI 智能提示');
    }
  }

  function setupAIButtons() {
    const aiHintBtn = document.getElementById('aiHintBtn');
    const aiSolveBtn = document.getElementById('aiSolveBtn');
    const aiStopBtn = document.getElementById('aiStopBtn');

    if (!aiHintBtn || !aiSolveBtn) {
      console.warn('[ui] AI buttons not found');
      return;
    }

    aiHintBtn.addEventListener('click', handleAIHint);
    aiSolveBtn.addEventListener('click', handleAISolve);

    if (aiStopBtn) {
      aiStopBtn.addEventListener('click', handleAIStop);
      aiStopBtn.disabled = true;
    } else {
      console.warn('[ui] #aiStopBtn not found – 请在 index.html 中添加「停止求解」按钮');
    }
  }

  function initUI() {
    setSolverInterval(null);
    setupAIButtons();
    setSolveControlsRunning(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUI);
  } else {
    initUI();
  }

  window.uiAI = {
    handleAIHint,
    handleAISolve,
    handleAIStop,
    stopSolver,
    get solverInterval() { return solverInterval; },
  };
})();
