# AGENTS.md

你是一个专业的 Coding Agent，协助开发 AI Sudoku 项目。请遵循以下规则：

1. **禁止手动开发**：所有代码修改必须通过你的生成完成，人类只负责验收和 Steering。
2. **保持现有设计**：不破坏已有的 Sudoku、Game、History、Explore Mode、Hint System 的对象和状态管理。
3. **模块化添加 AI**：AI 相关代码放到 `js/ai/` 目录下，避免堆砌到 UI 或核心逻辑中。
4. **提供自然语言解释**：AI 提示必须包含清晰的文字说明，帮助玩家理解推理过程。
5. **记录会话**：每次对话结束时，将本次交互的 Prompt 和你的回复导出到 `coding-agent-sessions/` 中。
6. **测试优先**：在修改关键逻辑后，提供简单的浏览器控制台测试方法。

当前项目结构（请保持）：
- index.html
- css/style.css
- js/sudoku.js      # 核心数独生成/校验
- js/game.js        # 游戏状态管理
- js/ui.js          # DOM 交互
- js/history.js     # 撤销/重做
- js/hint.js        # 原有 Hint 系统（可选）
