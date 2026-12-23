# AGENTS.md——实验包

本规则补充:[package rules](../AGENTS.md)编辑[experimental reference](README.md#status)界定实验性、可 他们说的可选性和官方地位;以下规则界定依赖性隔离和晋升。

- 包只属于这里 当它完全的公共合同是实验性或内部的。 释放包内的一个实验选项保留着它自己的产品角色.
- 命名新软件包`@deepseek-ai/dsh-<name>`{\fn黑体\fs22\bord1\shad0\3aHBE\4aH00\fscx67\fscy66\2cHFFFFFF\3cH808080}`@deepseek-ai/dsh-experimental-<name>`,并将其目录添加到`EXPERIMENTAL_PACKAGE_NAME_EXCEPTIONS`内[the experimental naming policy](../../scripts/experimental-package-policy.ts); 隔离检查和插件记录所有权只通过该映射来识别一个未固定的实验名称. 一个名字与`experimental`当软件包移动侬到产品组时,前缀必须更改,从而打破每个导入,依赖性条目,以及命名它的配置.`pnpm run constraints`拒绝外部的前缀`LEGACY_PREFIXED_EXPERIMENTAL_PACKAGE_DIRECTORIES`通话不能增长
包默认加入 dsh 释放家族:省略`private`设置`publishConfig.access: public`。仅在目录中`PRIVATE_EXPERIMENTAL_PACKAGE_DIRECTORIES`输入[the publication policy](../../scripts/experimental-package-policy.ts).`private: true`并省略`publishConfig`。 。 。 。
- 本组以外的软件包和应用程序不得在其中命名实验软件包`dependencies`, `optionalDependencies`,或`peerDependencies`. [Default-product isolation](../../scripts/verify-default-product-isolation.ts)还检查过境设施、运行时间进口和装运的CI成分。 实验包可能依赖于释放包和彼此. 测试可能通过实验包`devDependencies`;示例可以明确加载。
- 实验状态不放松工程、安全、文件、 不用周期、测试或快照要求。
- 出版一个实验性一揽子计划不会促进该计划或增加稳定的前景。 促销将一个套件移动到其产品-作用组. 无前缀软件包保留其 npm 名称和叶片`EXPERIMENTAL_PACKAGE_NAME_EXCEPTIONS`。带有遗产前缀的软件包根据该组命名规则重新命名。 更新影响进口和配置的原子弹,然后审查其公共合同、限制、测试证据、释放有效载荷、运行时间依赖者,并命名为稳定所有人。
