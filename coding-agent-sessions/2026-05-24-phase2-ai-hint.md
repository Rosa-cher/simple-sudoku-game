# Session: 阶段2 – AI 智能提示

**Date:** 2026-05-24

## User Prompt

实现 `getAIHint(grid)` 真实逻辑：唯一数（行/列/宫缺一数）→ 唯余法 → null；`getCandidates` 辅助函数；ui.js 高亮 + 浮动消息框，不自动填充；不修改 hint.js。

## 实现摘要

- `js/ai/aiService.js`: `getCandidates`, `findUniqueFillInUnit`, `findNakedSingle`, `getAIHint`
- `js/ui.js`: 高亮 `.ai-hint-highlight`，浮动 `#aiHintPanel`
- `css/style.css`: 面板与高亮样式

## 控制台测试

```javascript
const grid = [
  [5,3,0,0,7,0,0,0,0],
  [6,0,0,1,9,5,0,0,0],
  [0,9,8,0,0,0,0,6,0],
  [8,0,0,0,6,0,0,0,3],
  [4,0,0,8,0,3,0,0,1],
  [7,0,0,0,2,0,0,0,6],
  [0,6,0,0,0,0,2,8,0],
  [0,0,0,4,1,9,0,0,5],
  [0,0,0,0,8,0,0,7,9],
];
aiService.getAIHint(grid);
// 例如 r0c2 唯余法 → 4
```
