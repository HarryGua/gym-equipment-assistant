# MVP 验证记录

日期：2026-12-30  
环境：Windows、Node.js 22.23.2、DSH 0.4.0-rc.2、profile `desktop`

## 已执行并通过

| 项目 | 实际结果 |
|---|---|
| TypeScript 类型检查 | `npm run typecheck` 通过 |
| 数据 Schema 与关联校验 | 43 个器械、43 份指南、10 份完整指南；无 Schema/关系错误 |
| 自动化测试 | 27/27 通过：别名、OCR、重量单位误判、空结果、未知 ID、视觉歧义、指南模式、语言、错误参数、参考过滤、MCP、REST、畸形 Host、代理限流 |
| MCP 内存协议 | 精确暴露 `resolve_equipment`、`get_equipment_guide`、`find_references`；完成解析→指南→参考及未知 ID 错误 |
| 真实 stdio 进程 | `dist/src/mcp-server.js` 初始化、枚举和调用成功 |
| Streamable HTTP | `POST /mcp` 初始化、枚举和调用成功；`GET /health` 正常 |
| 公共 REST / OpenAPI | 3 组 HTTP 测试通过：Bearer/匿名、三个 POST 工具、器械清单、输入错误、未知 ID、405、404、429、OpenAPI 3.1 |
| HTTP 鉴权 | 测试令牌正确时可用；无/错令牌返回 401 |
| 具体参考链接 | 10/10 独立请求可访问；ACE/Rehabmart 对 Range 请求返回 206，其余为 200；可访问不等于内容审核 |
| DSH 插件安装与调用 | `@local/gym-equipment-mcp` 安装结果为 `applied`；运行时 Tool 目录列出三个工具；新 DSH 子会话直接调用 resolve/get_guide 成功，重新启用后返回 `application: applied` |
| DSH 技能发现 | `gym-equipment-assistant` 已出现在当前会话技能目录并成功加载 |
| AI 自动安装器 | `node --import tsx scripts/install.ts` 构建、生成当前机器配置并通过 stdio 验证；重复执行成功 |
| 发布包干净安装 | 从 `gym-equipment-assistant-0.2.0.tar.gz` 解压到独立目录后，`npm ci`、安装器和额外 stdio 验证均通过；未使用原项目的 `node_modules` |

HTTP 验证使用临时回环端口 3218 和仅用于测试的令牌；验证后进程已停止。没有启动公网服务。

AI 安装器生成的 DSH 目录为 `dist/install/dsh-bundle`，其中绝对路径已替换为当前安装位置。该生成目录未再次安装到当前 profile，避免覆盖正在使用的同名插件；其 YAML、清单和 MCP 入口已检查，实际新机器上的 DSH 插件安装与发现仍需在目标客户端验收。2027-01-01 已将用户提示词精简为“帮我安装健身器械助手：仓库地址”，根入口改为 `INSTALL.md`；CLIP 转为可选实验依赖，不再包含在默认安装中。

公开仓库已创建：<https://github.com/HarryGua/gym-equipment-assistant>。GitHub API 已核对 `main` 指向发布提交 `9e892160ea6163ab25c085d8fc85504f7f880379`，文件树与本地一致；本机到 `github.com:443` 的 Git 传输失败，发布通过 GitHub Git API 完成。尚未从另一台电脑或另一个 AI 客户端执行“读取远程提示词→克隆→安装”的完整验收，因此不能把该链路标记为已端到端验证。

## 公共化扩展验证（第二轮）

- 新增 `/v1/equipment`、三个 `/v1/tools/*`、`/openapi.json`、`/llms.txt` 和 `/` 服务摘要。
- `npm run export:tools` 已生成 [OpenAI 风格 function tools](../configs/openai-function-tools.json)。
- 编译后的生产入口已实测 `/`、`/llms.txt`、`/openapi.json` 和中文 UTF-8 解析；`高位下拉 → lat_pulldown`。Compose 配置语法检查通过。
- 公网只读审查后修复：畸形 Host 现返回 400，不再产生未处理异常；`TRUST_PROXY_HOPS` 从 XFF 右侧选键，回归测试通过。
- Docker CLI 存在，但 `docker build` 失败：无法连接 `dockerDesktopLinuxEngine`，本机 Docker 引擎未运行。**镜像构建和 Compose 启动仍待验证**，不能标记为通过。
- 尚未部署公共域名，也未完成豆包或其他托管模型的真实远程调用。

## 图片测试结果（首批 3 张）

图片集已有 10 张通过 SHA-256、重复文件、基本来源字段和 Pillow 解码检查；许可均来自 Wikimedia 的 CC0 / CC BY / CC BY-SA 记录，再分发仍须遵守各自署名和 SA 条款。完整台账见 `tests/image-sources.json`。

当前会话模型及唯一可用子代理模型均不接受图片输入，因此没有人工/多模态模型看图结论。实际视觉观察改用本地 `Xenova/clip-vit-base-patch32`、q8、43 个英文类别零样本分类；这是独立实验，不是专用识别模型，也不是来源标题匹配。

| 图片 | CLIP top-1（分数） | resolver 候选 | 识别判定 | 指南/参考链路 |
|---|---|---|---|---|
| `leg-press-001.jpg` | leg press（0.398） | leg_press 等 | Top-1、Top-3 命中；matched | 直接选择，5 步速查，1 条已核实参考 |
| `lat-pulldown-001.jpg` | barbell（0.083） | barbell、weight_plate、dip_station | Top-1、Top-3 均未命中 | 显式记录人工纠正为 lat_pulldown；5 步速查，1 条已核实参考 |
| `chest-press-001.jpg` | adjustable bench（0.281） | adjustable_bench、flat_bench、dumbbell | Top-1、Top-3 均未命中 | 显式记录人工纠正为 seated_chest_press；5 步速查，1 条已核实参考 |

汇总：**识别 Top-1 = 1/3，Top-3 = 1/3**；三张在“候选命中或人工纠正后”均取得指南和具体参考。`match_score` 与 CLIP softmax 分数分别保存，均不解释为识别置信度。

原始报告：[图片回归](image-smoke-2026-12-30.json)、[CLIP 输出](vision-results-2026-12-30.json)。可复跑文件为 `tests/image-cases.actual.json`；预期标签只参与评分，不进入 resolver。

这 3 张是按既定顺序选取的腿举、高位下拉和户外推胸，并未因失败而换图。样本太小，不能据此推断总体准确率；失败说明需要更好的视觉观察、OCR/局部特征、候选确认和补拍流程。

## 尚未完成的平台验收

- **DSH 上传图片后的完整对话**：新会话已验证直接 MCP 工具调用，但尚未完成“用户上传图片 → 视觉观察 → 候选确认 → 指南”的真人对话；当前开发模型无图片输入。
- **Codex / Claude Code**：已提供配置示例，未在对应客户端执行真实对话。
- **豆包**：未部署公网 HTTPS MCP，未按其当前 Skills + MCP 插件文档接入或实测。
- **公开远程 MCP**：未配置生产域名、TLS、OAuth/安全边界、限流和监控。

## 内容与识别限制

- 指南均为未经教练审核的通用草稿；33 份基础指南只提供通用流程，不具备完整型号调机细节。
- 没有独立视觉模型或专用分类器。图片测试中的“识别”由模型/人工观察与文本检索共同完成。
- 未进行真实场馆多品牌、多光线、多角度、未知器械和大规模重复照片隔离评测。
- 具体参考主要是英文网页和特定型号说明书；没有逐条核对并登记为中文指南的编写依据。
