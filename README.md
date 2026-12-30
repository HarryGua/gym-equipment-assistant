# 健身器械 AI 助手 MVP

根据 [全AI器械助手-MVP开发方案.md](全AI器械助手-MVP开发方案.md) 实现的本地知识库与 MCP 服务。AI 先从照片读取名称、铭牌 OCR 和结构特征，再由受控匹配层返回候选；用户确认后获取调机、动作、常见错误、安全结束和参考资料。

代码采用 [Apache-2.0](LICENSE)，`data/` 结构化数据采用 [CC BY 4.0](DATA-LICENSE.md)；第三方图片和外部资料保留各自许可。公开托管选择见 [HOSTING-CHOICE.md](docs/HOSTING-CHOICE.md)。

## 当前内容

- **43 个器械档案**：中文名、英文名、别名、OCR 关键词、外观特征和易混关系。
- **43 份指南**：10 份完整新手指南，33 份按类别生成的基础安全流程。
- **139 条参考记录**：10 条已于 2026-12-30 独立复核可访问的具体网页/说明书，129 条明确标注的 B 站、YouTube 和网页搜索入口。
- **3 个 MCP 工具**：`resolve_equipment`、`get_equipment_guide`、`find_references`。
- **共享 core**：CLI、MCP、HTTP 使用同一套匹配、校验和指南查询逻辑。
- **本地图片评测**：图片 SHA-256、来源/许可台账、Top-1/Top-3 和人工视觉观察记录。

> 所有指南均为 `status: draft`，未经教练或具体型号手册逐项审核。`match_score` 是文本/特征检索相关度，不是识别置信度。不要把候选排序当成品牌型号鉴定。

## 快速开始

把下面这句话发给能访问 GitHub、可以执行终端命令并配置 MCP 的 AI 助手，即可开始自动安装：

```text
请读取 https://raw.githubusercontent.com/HarryGua/gym-equipment-assistant/main/docs/AI-INSTALL.md ，按其中步骤从 https://github.com/HarryGua/gym-equipment-assistant 为我安装“健身器械助手”。你可以检查环境、安装依赖、构建并生成 MCP 配置；修改我已有的客户端配置前先备份，只新增 gym_equipment，不要覆盖其他 MCP 服务。完成后验证三个工具，并告诉我是否需要新开会话。
```

完整说明见 [AI-INSTALL.md](docs/AI-INSTALL.md)。普通聊天 AI 如果不能读取网址、执行命令或修改 MCP 配置，无法仅凭这句话完成安装。

要求 Node.js 22+ 和 npm。

```powershell
npm ci
npm run build
npm run typecheck
npm test
npm run validate:data
```

生成当前机器的 DSH 插件目录和通用 MCP 配置，并验证 stdio 传输：

```powershell
npm run install:local
```

生成文件位于 `dist/install/`。DSH 安装 `dist/install/dsh-bundle`，其他客户端只合并生成的 `gym_equipment` 配置；不要把示例中的个人绝对路径用于另一台电脑。

直接运行 CLI：

```powershell
node dist/src/cli.js list
node dist/src/cli.js resolve "倒蹬机"
node dist/src/cli.js resolve --ocr "LEG PRESS" --features "宽大踏板,斜置座椅"
node dist/src/cli.js guide leg_press --mode quick
node dist/src/cli.js guide cable_crossover --mode safety
node dist/src/cli.js references leg_press --language zh-CN
node dist/src/cli.js references --verifiedOnly
```

开发时可用 `node --import tsx src/cli.ts ...`。部分 npm 版本会吞掉 `--name` 等 npm 自身识别的参数，因此带参数时优先使用上面的 Node 命令，或使用 `--json` 传完整对象。

```powershell
node dist/src/cli.js resolve --json '{"ocr_text":"LAT PULLDOWN","visual_features":["大腿压垫","头顶钢线"]}'
```

## 三个工具

### `resolve_equipment`

输入：`name`、`brand`、`model`、`ocr_text`、`visual_features`、`limit`。

- 返回最多 3 个候选、匹配依据、状态、是否必须确认及补拍建议。
- 匹配顺序：别名/型号精确匹配 → OCR → 外观与易混关系 → 模糊搜索。
- 单独输入品牌不会推断型号；没有有效证据时返回空候选。
- 该工具不读取图片文件，也不执行 OCR 或视觉识别。图片由支持视觉的模型/客户端观察。

### `get_equipment_guide`

输入：`equipment_id`、`mode`、`locale`。

- `full`：用途、目标部位、调机、起始位、动作、错误纠正、结束/下机、5 步速查、安全和停止信号。
- `quick`：5 步速查、关键安全和停止信号。
- `setup`：调机和起始位置。
- `safety`：常见错误、结束/下机、安全注意和停止信号。
- 当前正文只有中文；`locale=en` 会返回英文名并明确标注教程未翻译。

### `find_references`

输入：`equipment_id`、`language`、`type`、`verified_only`、`include_search_entries`、`limit`。

- 具体链接：`is_search_entry=false`；`verified=true` 只表示在记录日期访问成功，不表示内容经教练审核。
- 搜索入口：`type=search`、`is_search_entry=true`、`verified=false`，不是具体视频或手册。

## 在 DSH 中使用

当前 `desktop` profile 已安装本地 bundle：[dsh-bundle/package.json](dsh-bundle/package.json)，连接名为 `gym_equipment`，使用编译后的 stdio 服务。

代码或数据更新后：

```powershell
npm run build
```

然后在 DSH 的 **插件** 页禁用再启用“健身器械助手”，或重启 DSH，让 stdio 子服务加载新构建。若移动项目目录或更换 Node.js 路径，需要同步修改 [dsh-bundle/cordis.patch.yml](dsh-bundle/cordis.patch.yml) 并重新启用插件。

项目技能位于 [.dsh/skills/gym-equipment-assistant/SKILL.md](.dsh/skills/gym-equipment-assistant/SKILL.md)，完整规则位于 [skill/gym-equipment-assistant/SKILL.md](skill/gym-equipment-assistant/SKILL.md)。新会话可直接上传图片并说：“先识别候选，确认后给我腿举机的调机和安全步骤。”

## Codex / Claude Code / 其他 MCP 客户端

配置示例在 [configs/](configs/)。把 `C:/projects/健身` 和 Node.js 路径替换为本机实际值，并先运行 `npm run build`。这些客户端的真实对话测试尚未执行；MCP stdio 协议已由本项目独立测试。

技能可复制到对应客户端支持的项目/用户技能目录。不要假定所有客户端都支持图片输入、结构化输出或相同的技能目录；以各宿主当前文档为准。

## HTTP / 公共 API 入口

本地回环测试：

```powershell
$env:HOST="127.0.0.1"
$env:PORT="3000"
$env:MCP_AUTH_TOKEN="replace-with-a-long-random-token"
node dist/src/http-server.js
```

- MCP：`POST http://127.0.0.1:3000/mcp`，无状态 Streamable HTTP，JSON 响应。
- REST：`POST /v1/tools/resolve_equipment`、`/v1/tools/get_equipment_guide`、`/v1/tools/find_references`。
- 器械清单：`GET /v1/equipment`；OpenAPI 3.1：`GET /openapi.json`；模型入口摘要：`GET /llms.txt`。
- 健康检查：`GET http://127.0.0.1:3000/health`。
- 除回环地址外，未设置 `MCP_AUTH_TOKEN` 会拒绝启动。
- 匿名公开只读需显式设置 `ALLOW_ANONYMOUS_READONLY=true`，并配置 `RATE_LIMIT_PER_MINUTE`。
- 多模型接入详见 [PUBLIC-API.md](docs/PUBLIC-API.md)，公网部署详见 [DEPLOYMENT.md](docs/DEPLOYMENT.md)。
- 不要把这个 HTTP 服务不经 HTTPS 直接暴露到公网；生产还应配置网关限流、监控和日志策略。

## 数据维护

```text
data/equipment.json             # 手工维护：身份、别名、外观、易混关系
data/guides.full.json           # 手工维护：10 份完整指南
data/references.specific.json   # 手工维护：具体视频/手册/网页
scripts/build-data.ts           # 生成基础指南与搜索入口
data/guides.json               # 生成文件，勿手改
data/references.json           # 生成文件，勿手改
schemas/                       # JSON Schema 2020-12
```

修改后运行：

```powershell
node --import tsx scripts/build-data.ts
npm run typecheck
npm test
npm run validate:data
```

重新检查具体链接：

```powershell
node --import tsx scripts/verify-references.ts
```

HTTP 2xx/3xx 仅代表本次请求可访问；反爬、地区限制和临时超时需要人工复核。不要把搜索结果页填成具体视频，也不要虚构标题、创作者或时间戳。

## 图片测试集

详见 [tests/IMAGE-TESTING.md](tests/IMAGE-TESTING.md) 和 [tests/image-sources.json](tests/image-sources.json)（下载完成后生成）。许可不明的图片被 `.gitignore` 排除，只供本地测试；来源和许可台账仍应保留。

当前已有 10 张 Wikimedia Commons 图片，覆盖 8 类；逐张署名与许可见 [tests/IMAGE-SOURCES.md](tests/IMAGE-SOURCES.md)。这些图片均允许再分发，但 CC BY / CC BY-SA 图片必须署名，BY-SA 还需遵守相同方式共享要求。

快速流程：

1. 查看 `tests/images/` 中的图片，在 `tests/image-cases.json` 填写**实际观察到的**名称、OCR 和外观特征。
2. `expected_equipment_ids` 只用于评分，不会传入匹配器。
3. 运行 `npm run test:images -- --limit 3`，查看 `tests/image-results.json`。

如果当前模型不能读图，可按 [tests/IMAGE-TESTING.md](tests/IMAGE-TESTING.md) 的可选步骤运行本地 CLIP 零样本实验，并将其结果与人工视觉复核分开记录。

## 尚未完成 / 不能宣称的事项

- 未训练专用视觉分类器；当前没有独立的像素识别模型，识别质量取决于宿主视觉观察和文本匹配。
- 未完成真实场馆、多品牌、多角度、大规模 Top-1/Top-3 评测。
- 未完成教练审核、具体型号逐项安全核对、英文指南或真实新手可用性测试。
- 未部署公网 HTTPS，未完成豆包或其他平台的真实账号接入与对话验收。
- 公共 REST/OpenAPI 已实现并通过本地测试，但尚未获得公共域名或实际公网可用性验证；Docker 镜像因本机引擎未启动而未完成构建。
- 具体参考以英文教学页和型号手册为主；搜索入口不保证内容正确、可访问或适合当前型号。

验收记录见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。
