# Open source contributions

[← Klika-Wong](https://github.com/Klika-Wong) · 点击 PR 编号查看代码与评审，合并日期按 UTC 显示。

![Contribution totals](assets/contributors/summary.svg)

## <img src="assets/contributors/orca-logo.svg" width="38" height="38" alt="" valign="middle"> [Orca](https://github.com/stablyai/orca)

**230.3k stars** · **1 merged PR**

| PR&nbsp;·&nbsp;UTC | 解决的问题与效果 |
| :--- | :--- |
| **[#78611](https://github.com/stablyai/orca/pull/78611)**<br><sub>2026-12-24</sub> | **提高状态栏用量条的可读性**，深色主题对比度从 2.26∶1 提升至 5.17∶1，浅色主题从 1.72∶1 提升至 3.49∶1。<br><sub>fix(status-bar): improve usage bar contrast in light and dark themes</sub> |

## <img src="assets/contributors/cherry-studio-logo.svg" width="38" height="38" alt="" valign="middle"> [Cherry Studio](https://github.com/CherryHQ/cherry-studio)

**55.1k stars** · **4 merged PRs**

| PR&nbsp;·&nbsp;UTC | 解决的问题与效果 |
| :--- | :--- |
| **[#29803](https://github.com/CherryHQ/cherry-studio/pull/29803)**<br><sub>2026-12-27</sub> | 复用旧版 MCP 服务的协议识别结果，在 56 个模拟服务的重复预热测试中，子进程启动次数从 112 次减至 56 次，**耗时中位数缩短 48.1%**。<br><sub>perf(mcp): reuse recent legacy discovery for stdio servers</sub> |
| **[#29788](https://github.com/CherryHQ/cherry-studio/pull/29788)**<br><sub>2026-12-26</sub> | 调度器有空位就预热下一个 MCP 服务，在并发上限同为 3 的模拟测试中，12 个任务的总耗时中位数**从 502 毫秒降至 281 毫秒**。<br><sub>perf(mcp-catalog): refill prewarm slots as servers finish</sub> |
| **[#29967](https://github.com/CherryHQ/cherry-studio/pull/29967)**<br><sub>2026-12-24</sub> | 让用户在模型**生成回复期间就能看到最新的上下文占用率**，无需等整条回复结束。<br><sub>fix(chat): show reported context usage during streaming</sub> |
| **[#29789](https://github.com/CherryHQ/cherry-studio/pull/29789)**<br><sub>2026-12-23</sub> | 修复了搜索不到 MCP 服务时**按回车误开设置并丢失草稿**的问题，关闭搜索面板也会保留输入内容。<br><sub>fix(composer): preserve drafts when Enter finds no MCP server</sub> |
