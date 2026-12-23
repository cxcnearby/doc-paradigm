# AGENTS.md — Vendored 包

本目录包含 Cordis 框架及其基础库的源码 vendored 副本，以及 `im/` 下从 Satori 派生的 IM 包。`vendor/README.md` 保存 Cordis 集合的 manifest（元数据清单）、本地修改日志与同步程序；`vendor/im/README.md` 为 IM 包保存同样内容。

**不要随意编辑 `vendor/*/src/` 或 `vendor/im/*/src/` 文件。** 每一处相对上游的本地分歧，都必须在负责该包的 README 的 “Local modifications” 下详尽记录，并在 `vendor/README.md` 中分类为 Build (B)、Upstream (U) 或 Patch (P)，或在 `vendor/im/README.md` 中记为 `I` 条目。vendored 的 `tsconfig.json` 文件是例外——它们被重新生成为适配 monorepo 构建，并且可以为类型检查策略变更（例如 `noImplicitAny`）而改动。

当变更不可避免时，遵循负责该包的 README 中的同步程序。
