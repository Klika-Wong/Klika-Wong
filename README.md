<div align="center">

<h1>Klika-Wong</h1>

<p><b>Building local-first infrastructure for multi-agent coding.</b><br>
One verifiable handoff ledger underneath, one Windows desktop workbench on top — zero vector DBs, zero blind auto-approval.</p>

<p><sub>专注<b>本地优先的多智能体协作工程工具</b>：底层是可核验的跨客户端交接账本，上层是 Windows 多模型调度工作台。</sub></p>

<p>
  <a href="https://pypi.org/project/handoff-ledger-mcp/"><img src="https://img.shields.io/pypi/v/handoff-ledger-mcp?color=176B55&label=handoff-ledger-mcp" alt="PyPI"></a>
  <a href="https://pypistats.org/packages/handoff-ledger-mcp"><img src="https://img.shields.io/pypi/dm/handoff-ledger-mcp?label=PyPI%20downloads" alt="PyPI downloads"></a>
  <a href="https://registry.modelcontextprotocol.io/v0.1/servers?search=handoff-ledger-mcp"><img src="https://img.shields.io/badge/MCP%20Registry-v0.5.0-0969DA" alt="Official MCP Registry"></a>
  <a href="https://github.com/Klika-Wong/handoff-ledger-mcp/blob/main/pyproject.toml"><img src="https://img.shields.io/badge/Python-3.10%2B-3776AB" alt="Python 3.10+"></a>
  <a href="https://github.com/Klika-Wong/handoff-ledger-mcp/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue" alt="MIT License"></a>
</p>

<!-- contributors:start -->
<!-- contributors:verified 2026-12-29T03:44:44.188Z -->
<p>
  <a href="https://github.com/Klika-Wong/Klika-Wong/blob/main/CONTRIBUTIONS.md" title="View all featured projects and merged pull requests"><img src="https://raw.githubusercontent.com/Klika-Wong/Klika-Wong/main/assets/contributors/summary.svg?v=f6f4f01284" width="552" alt="Open source contributions · 2 projects · 285.4k combined project stars · 5 merged PRs"></a>
</p>
<p>
  <a href="https://github.com/stablyai/orca/pull/78611"><img src="https://raw.githubusercontent.com/Klika-Wong/Klika-Wong/main/assets/contributors/orca.svg?merged=1&amp;v=042d92cfd7" width="270" height="56" alt="Orca contributor · 1 merged PR · 230.3k stars" title="Orca #78611 · 230.3k stars"></a>
  &nbsp;
  <a href="https://github.com/CherryHQ/cherry-studio/pulls?q=is%3Apr+is%3Amerged+author%3AKlika-Wong"><img src="https://raw.githubusercontent.com/Klika-Wong/Klika-Wong/main/assets/contributors/cherry-studio.svg?merged=4&amp;v=40fd0788f1" width="270" height="56" alt="Cherry Studio contributor · 4 merged PRs · 55.1k stars" title="View my merged pull requests in Cherry Studio · 55.1k stars"></a>
</p>
<!-- contributors:end -->

</div>

---

### Flagship Demo · 5 秒看懂我在做什么

<p align="center">
  <a href="https://github.com/Klika-Wong/handoff-ledger-mcp">
    <img src="https://raw.githubusercontent.com/Klika-Wong/handoff-ledger-mcp/main/docs/readme/walkthrough.gif" alt="Handoff Ledger MCP demo: Agent B immediately catches that src/auth.py changed while tests stayed unchanged">
  </a>
</p>

<p align="center"><sub>Switch from Claude Code to Codex mid-task without retelling context — SHA-256 receipts catch stale files the moment the next agent resumes.<br>从 Claude Code 切到 Codex 无需复述前情：接手瞬间自动用 SHA-256 揪出已变动的过时文件。</sub></p>

```sh
# Try handoff-ledger-mcp v0.5.0 in two lines (Python + SQLite FTS5, zero cloud/Docker)
claude mcp add -s user handoff-ledger -- uvx handoff-ledger-mcp serve --agent claude-code
codex  mcp add         handoff-ledger -- uvx handoff-ledger-mcp serve --agent codex
```

---

### Flagship Projects · 主力产品

<table>
  <tr>
    <td width="50%" valign="top">
      <p>
        <img src="https://raw.githubusercontent.com/Klika-Wong/handoff-ledger-mcp/main/docs/readme/logo.png" width="28" height="28" align="absmiddle" alt="Handoff Ledger">
        &nbsp;<b><a href="https://github.com/Klika-Wong/handoff-ledger-mcp">handoff-ledger-mcp</a></b>
      </p>
      <p>
        <a href="https://pypi.org/project/handoff-ledger-mcp/"><img src="https://img.shields.io/pypi/v/handoff-ledger-mcp" alt="PyPI"></a>
        <a href="https://glama.ai/mcp/servers/Klika-Wong/handoff-ledger-mcp"><img src="https://glama.ai/mcp/servers/Klika-Wong/handoff-ledger-mcp/badges/score.svg" alt="Glama"></a>
      </p>
      <p><b>Local MCP ledger shared across Claude Code, Codex, Cursor, OpenCode &amp; Gemini CLI.</b><br>
      <sub>多个 AI 编程助手共用一本本地项目账本，跨客户端接力不丢进度与证据。</sub></p>
      <ul>
        <li><b>Freshness &amp; token savings</b>: SHA-256 receipts, unchanged-excerpt confirmation (<code>held_excerpt_sha256</code>), and multi-source <code>evidence_recheck</code></li>
        <li><b>Human-in-the-loop</b>: Zero MCP approval tools; operator controls <code>hl direct</code>, <code>hl approve</code> &amp; <code>hl review</code></li>
        <li><b>Multi-peer &amp; ops (v0.5.0)</b>: 2–6 peer rosters, exact-version verifiers, shared task token budgets (<code>hl usage</code>), opt-in <code>hl service</code> &amp; offline bundles</li>
      </ul>
      <p>
        <a href="https://pypi.org/project/handoff-ledger-mcp/">PyPI</a> ·
        <a href="https://github.com/Klika-Wong/handoff-ledger-mcp/releases/tag/v0.5.0">v0.5.0 Release</a> ·
        <a href="https://github.com/Klika-Wong/handoff-ledger-mcp/blob/main/docs/guide.en.md">Guide</a> ·
        <a href="https://github.com/Klika-Wong/handoff-ledger-mcp/milestone/3">v0.6.0 Roadmap</a>
      </p>
    </td>
    <td width="50%" valign="top">
      <p>
        <img src="https://raw.githubusercontent.com/Klika-Wong/model-desk-workbench/main/docs/readme/logo.png" width="28" height="28" align="absmiddle" alt="Model Desk Workbench">
        &nbsp;<b><a href="https://github.com/Klika-Wong/model-desk-workbench">model-desk-workbench</a></b>
      </p>
      <p>
        <a href="https://github.com/Klika-Wong/model-desk-workbench/actions/workflows/frontend-build.yml"><img src="https://github.com/Klika-Wong/model-desk-workbench/actions/workflows/frontend-build.yml/badge.svg?branch=main" alt="Frontend Build"></a>
        <a href="https://github.com/Klika-Wong/model-desk-workbench/blob/main/%E5%BA%94%E7%94%A8/%E5%89%8D%E7%AB%AFv6/package.json"><img src="https://img.shields.io/github/package-json/v/Klika-Wong/model-desk-workbench?filename=%E5%BA%94%E7%94%A8%2F%E5%89%8D%E7%AB%AFv6%2Fpackage.json&label=UI" alt="UI Version"></a>
      </p>
      <p>
        <a href="https://github.com/Klika-Wong/model-desk-workbench">
          <img src="https://raw.githubusercontent.com/Klika-Wong/model-desk-workbench/main/docs/readme/walkthrough.gif" alt="Model Desk Workbench desktop demo">
        </a>
      </p>
      <p><b>Windows desktop workbench for orchestrating multiple AI coding agents in one repo.</b><br>
      <sub>Windows 多 AI 协作桌面工作台：任务派发、分阶段 Diff 审查、MCP 记忆与原生用量核算。</sub></p>
      <ul>
        <li><b>Visual review &amp; control</b>: Stage-by-stage Diff inspection, scoped file approvals &amp; native usage atlas</li>
        <li><b>v6.1 in progress</b>: Versioned model pricing, shadow routing by difficulty, local-program split &amp; MCP receipt ingestion</li>
      </ul>
      <p>
        <a href="https://github.com/Klika-Wong/model-desk-workbench">Repository</a> ·
        <a href="https://github.com/Klika-Wong/model-desk-workbench/milestone/1">v6.1 Roadmap</a>
      </p>
    </td>
  </tr>
</table>

```text
Claude Code / Codex / Cursor / OpenCode / Gemini CLI
        │  MCP (stdio)
        ▼
handoff-ledger-mcp (v0.5.0) ── SHA-256 receipts · evidence reuse · token budgets · offline bundles
        ▲
        │  Desktop orchestration, diff review & cost routing (v6.1)
model-desk-workbench        ── Multi-model pool · usage atlas · acceptance calibration (Windows)
```

---

### Creative Work & Archives · 视觉创作与过往项目

- **[AIGC-Portfolio-klika](https://github.com/Klika-Wong/AIGC-Portfolio-klika)** — Personal AIGC visual portfolio documenting original character design, iterative prompt engineering, visual references, and Live2D layer breakdowns. / 个人 AIGC 原创角色视觉资产作品集（原创人设、提示词工程、参考图与 Live2D 拆层）。

<details>
<summary>Past Explorations (Archived) · 过往探索（已归档）</summary>

- [functional-differentiation-research](https://github.com/Klika-Wong/functional-differentiation-research) — Exploratory research on learning-driven functional differentiation &amp; reusable modules in recurrent networks
- [FeltLedger](https://github.com/Klika-Wong/FeltLedger) — Local-first Texas Hold'em hand recorder and strategy study prototype (pure Python)
- [Color-emergency](https://github.com/Klika-Wong/Color-emergency) — Interactive game project archive

</details>
