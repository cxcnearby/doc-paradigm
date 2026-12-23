# AGENTS.md — 仓库脚本

检查脚本以不经过 shell 的方式调用 pnpm，在读入时把仓库相对 glob 路径规范成 `/`，并把平台适配留在需要它的那项检查里，而不是做成共享平台层。源码归属检查使用能识别语法的发现方式，防止语料为空或被收窄，并测试每一种会改变检测边界的准入／排除形态。

脚本 spec 并发运行；每个端口、临时路径和子进程都要在拆除时由负责方收尾（[执行模型](../docs/testing.md#how-specs-execute)、[可靠性 skill（技能）](../.agents/skills/dsh-ci-test-reliability/SKILL.md)）。

编译器调用经由 [typescript-compiler.ts](typescript-compiler.ts)（`tsc-compat`；选择与 CLI（命令行界面）规则见 [development.md](../docs/development.md#typescript-project-layout)）。在脚本内部，命令开始时用 `resolveCommandCompiler` 解析一次编译器，用 `implementationArgs` 启动各步骤，把 `CI`／实验开关的读取留给 `resolveCompilerSelection`，并把任何实现差异放进该模块的表中，而不是在调用方分支。
