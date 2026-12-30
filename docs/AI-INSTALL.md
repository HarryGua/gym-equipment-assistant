# AI 安装说明：健身器械助手

本文件供获得用户明确安装授权的 AI 编程助手或 DSH Agent 执行。目标是把本地只读 MCP 服务安装到当前电脑，不部署云服务器、不开放 HTTP 端口、不需要模型 API Key。

## 给用户的一句话提示词

本项目公开仓库为 <https://github.com/HarryGua/gym-equipment-assistant>。可直接发送：

```text
请读取 https://raw.githubusercontent.com/HarryGua/gym-equipment-assistant/main/docs/AI-INSTALL.md ，按其中步骤从 https://github.com/HarryGua/gym-equipment-assistant 为我安装“健身器械助手”。你可以检查环境、安装依赖、构建并生成 MCP 配置；修改我已有的客户端配置前先备份，只新增 gym_equipment，不要覆盖其他 MCP 服务。完成后验证三个工具，并告诉我是否需要新开会话。
```

如果使用的是 Fork、私有副本或本地压缩包，将 `<项目来源>` 换成实际仓库或解压目录：

```text
请读取 <项目来源>/docs/AI-INSTALL.md，并按其中步骤为我安装“健身器械助手”。你可以检查环境、安装项目依赖、构建并生成 MCP 配置；涉及修改其他客户端已有配置时先备份并只新增 gym_equipment，不要覆盖我已有的 MCP 服务。完成后验证三个工具，并告诉我是否需要新开会话。
```

如果已经拿到项目目录，直接把 `<项目来源>` 换成该目录的绝对路径，并让 AI 读取其中的 `docs/AI-INSTALL.md`。

## 执行步骤

1. **确认来源和目录**
   - 只使用用户明确提供的仓库、压缩包或本地目录，不要搜索或运行来历不明的安装脚本。
   - 如果项目已存在，进入项目目录并检查是否有用户未提交的改动；不要执行 `git reset --hard`、清理未跟踪文件或覆盖这些改动。
   - 如果需要新克隆，先确认目标目录不存在或为空，再执行 `git clone <仓库地址> <目标目录>`。不要在用户的系统目录或已有无关项目目录中初始化仓库。

2. **检查 Node.js**
   - 运行 `node --version`，需要 Node.js 22 或更高版本。
   - 已满足要求时不要重复安装。缺失或版本过低时，使用当前系统受信任的包管理器或 Node.js 官方安装方式；先向用户说明将要执行的系统级安装。不要下载未知来源的二进制文件。

3. **安装、构建并验证**

   在项目根目录运行：

   ```bash
   npm ci
   npm run build
   node --import tsx scripts/install.ts
   ```

   `install.ts` 在依赖已存在时不会每次删除重装；它会生成适用于当前电脑的配置，并通过 stdio 验证 MCP 初始化、工具列表和 `resolve_equipment` 查询。若脚本报错，停止后续配置，保留完整错误并排查，不要反复猜测性修改。

4. **接入 DSH**
   - 读取 `dist/install/install-result.json` 中的 `dshBundle`。
   - 如果当前 Agent 有 `plugin_manager` 的 `install_bundle` 能力，先列出已有 bundle；若同名插件已存在，优先修复/更新原条目，不要创建重复插件。以返回的 `application`、`warnings` 和 `nextStep` 判断是否生效。
   - 如果没有该工具，不要直接修改 DSH profile 的 `package.json`、`cordis.patch.yml` 或在 profile 目录运行包管理器。请用户打开 **插件** 页，选择 **添加插件**，安装 `dshBundle` 指向的本地目录。
   - 安装后检查是否出现 `mcp__gym_equipment__resolve_equipment`、`mcp__gym_equipment__get_equipment_guide` 和 `mcp__gym_equipment__find_references`。当前会话没有新工具时，请用户新开会话或重新启用插件，不要谎称已经热加载成功。

5. **接入其他 MCP 客户端**
   - 只有在已经确认客户端类型、配置文件位置和合并格式时才自动修改；修改前备份原文件。
   - JSON 客户端可参考 `dist/install/mcp.json`，只把 `mcpServers.gym_equipment` 合并进现有配置，保留其他服务器。
   - Codex TOML 可参考 `dist/install/codex.config.toml`，只新增 `[mcp_servers.gym_equipment]` 段。
   - 不要把示例中的 `C:/projects/健身` 或其他机器的绝对路径复制到新安装；必须使用安装器生成的当前路径。
   - 技能目录和图片输入能力因客户端而异。未确认支持时，不要声称已经安装技能或自动视觉识别；MCP 服务本身不读取图片。
   - 项目附带的技能说明位于 `dist/install/skills/gym-equipment-assistant/SKILL.md`。只有确认客户端的技能发现目录和格式后才复制；复制后仍需按该客户端要求重新加载或新开会话。

6. **验收与汇报**
   - 确认安装器输出包含 `"ok": true`，且 `verify-transports` 返回 `transport: "stdio", ok: true`。
   - 能调用工具后，用 `{"ocr_text":"LEG PRESS"}` 测试候选，再用返回的 `leg_press` 调用 `get_equipment_guide`。
   - 向用户报告实际安装目录、验证结果、是否需要重启/新会话，以及哪些客户端接入尚未验证。
   - 不索取或记录模型 API Key；此本地 MCP 不需要密钥，也不会启动 HTTP 服务。

## 更新

在保留用户数据和本地改动的前提下更新项目，然后重新执行：

```bash
npm ci
npm run build
node --import tsx scripts/install.ts
```

对本地目录形式的 DSH bundle，重新启用插件或按 DSH 返回的 `nextStep` 使更新生效。不要重复创建同名条目。

## 卸载

在 DSH **插件** 页移除“健身器械助手”，或由具备能力的 Agent 使用 `remove_bundle`。其他客户端从自己的配置中删除 `gym_equipment` 段。确认没有客户端再使用后，可删除项目目录；删除前让用户确认，不要删除用户另行修改过的数据。
