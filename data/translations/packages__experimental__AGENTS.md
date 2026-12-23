# AGENTS.md — 实验性包

这些规则补充 [包规则](../AGENTS.md)。[实验性参考](README.md#status) 定义实验性、可选与 Official 状态；下列规则定义依赖隔离与晋升。

- 只有当包的完整公开约定是实验性或仅内部时，它才属于此处。发布包内部的实验性选项仍留在其所属产品角色中。
- 将新包命名为 `@deepseek-ai/dsh-<name>`，绝不要命名为 `@deepseek-ai/dsh-experimental-<name>`，并将其目录加入 [实验性命名策略](../../scripts/experimental-package-policy.ts) 中的 `EXPERIMENTAL_PACKAGE_NAME_EXCEPTIONS`；隔离检查与插件记录所有权只通过该映射识别无前缀的实验性名称。带 `experimental` 前缀的名称在包移入产品组时必须更改，这会破坏每一个命名它的导入、依赖条目与配置。`pnpm run constraints` 拒绝 `LEGACY_PREFIXED_EXPERIMENTAL_PACKAGE_DIRECTORIES` 之外的该前缀，且该列表不得增长。
- 包默认加入 dsh 发布家族：省略 `private`，并设置 `publishConfig.access: public`。只有 [发布策略](../../scripts/experimental-package-policy.ts) 中 `PRIVATE_EXPERIMENTAL_PACKAGE_DIRECTORIES` 里的目录保持私有：设置 `private: true` 并省略 `publishConfig`。
- 本组之外的发布包与应用不得在 `dependencies`、`optionalDependencies` 或 `peerDependencies` 中命名实验性包。[默认产品隔离](../../scripts/verify-default-product-isolation.ts) 还会在 CI 中检查传递安装、运行时导入与已交付组合。实验性包可以依赖发布包以及彼此。测试可以通过 `devDependencies` 使用实验性包；示例可以显式加载它们。
- 实验性状态并不放宽工程、安全、文档、生命周期、测试或快照要求。
- 发布实验性包并不会晋升它，也不会增加稳定性承诺。晋升会把包移到其产品角色组。无前缀包保留其 npm 名称，并离开 `EXPERIMENTAL_PACKAGE_NAME_EXCEPTIONS`。带遗留前缀的包按该组命名规则重命名。原子地更新受影响的导入与配置行，然后评审其公开约定、限制、测试证据、发布载荷、运行时依赖方，以及已命名的稳定所有者。
