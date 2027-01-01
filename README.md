# 健身器械 AI 助手

本地运行的器械知识库与 MCP 服务：AI 先识别名称、铭牌文字和外观特征，再返回候选；用户确认后提供调机、安全步骤、常见错误和参考资料。

- 43 个器械档案、43 份指南、139 条参考记录。
- 3 个只读 MCP 工具：`resolve_equipment`、`get_equipment_guide`、`find_references`。
- 数据和检索都在本地，不需要云服务器或模型 API Key。

## 安装

把下面一句话发给能执行终端命令、配置 MCP 的 AI 助手：

```text
帮我安装健身器械助手：https://github.com/HarryGua/gym-equipment-assistant
```

AI 应读取仓库根目录的 [INSTALL.md](INSTALL.md) 并完成安装。也可以直接把 [INSTALL.md](INSTALL.md) 发给 AI，或在已有项目目录中运行：

```bash
npm ci
npm run install:local
```

需要 Node.js 22+。生成的 DSH 插件和通用 MCP 配置位于 `dist/install/`；其他客户端只合并 `gym_equipment`，不要覆盖已有配置。普通聊天 AI 如果不能执行命令或修改 MCP 配置，无法自动安装。

## 使用

安装后可直接说：

> 我刚用了腿举机，帮我确认器械并给出调机和安全下机步骤。

图片由支持视觉的 AI 模型观察；本服务本身不读取图片，也不会凭外观硬报品牌型号。指南仍是未经教练或具体型号手册逐项审核的草稿，实际调节、限位和安全锁以机身说明及现场工作人员指导为准。

## 项目结构

```text
core/       匹配、校验和指南逻辑
src/        CLI、MCP、HTTP 适配
data/       器械、指南和参考资料
schemas/    JSON Schema
scripts/    安装、构建和维护脚本
skill/      可选的 AI 使用规则
dsh-bundle/ DSH 插件元数据与路径模板
docs/       开发、部署、验证和早期调研资料
```

开发、CLI、HTTP API、数据维护和测试见 [DEVELOPMENT.md](docs/DEVELOPMENT.md)；公网部署见 [DEPLOYMENT.md](docs/DEPLOYMENT.md)；验收记录见 [VERIFICATION.md](docs/VERIFICATION.md)。

## 许可

代码采用 [Apache-2.0](LICENSE)，`data/` 结构化数据采用 [CC BY 4.0](DATA-LICENSE.md)。第三方图片、外部资料和依赖保留各自许可，详见 [NOTICE](NOTICE) 与 [DATA-LICENSE.md](DATA-LICENSE.md)。
