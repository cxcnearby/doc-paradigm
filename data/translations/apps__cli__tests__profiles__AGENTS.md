# AGENTS.md — Profile 集成测试

本目录树负责已交付 `dsh` profile（配置档）的跨包行为。通过 `apps/cli/src/bin.ts` 并带上 `--profile <name>` 或 `<name>` 简写来启动产品场景；仅当公开的 profile 输出无法暴露所断言的内部证据时，才允许使用仅测试用的 Loader 驱动。

仅当 CLI（命令行界面）profile 组装是主题时，才在此处保留组合。把包特定的 Loader 配置和驱动移入该包的 `tests/fixtures/`。已录制会话的回放属于顶层 `snapshots/`；其他预期输出使用 `*.expected.e2e.ts` 和负责方本地的 `expected/` 目录。

面向用户的可选叠加层位于 `apps/cli/config/examples/` 下，并在 `docs/user/` 下有已发布的指南。它们是产品资产，不是测试 fixture（测试前置数据）。
