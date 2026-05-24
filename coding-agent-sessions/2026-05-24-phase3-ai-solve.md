# Session: 阶段3 – AI 逐步求解

**Date:** 2026-05-24

## 实现

- `solveStepByStep` 返回 `{ next, stop, getGrid }`，内部 `StepSolver` 增量回溯（MRV）
- `ui.js`: `solverInterval` + 500ms `setInterval`，停止按钮，禁用输入
- `index.html`: `#aiStopBtn`

## 控制台测试

```javascript
const grid = game.getGrid();
const ctrl = aiService.solveStepByStep(
  grid,
  s => console.log(s),
  () => console.log('done'),
  e => console.error(e)
);
ctrl.next(); // 手动单步
```
