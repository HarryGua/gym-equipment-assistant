# 安装健身器械助手

这是给 AI 执行的安装说明。用户提供本仓库地址即表示授权安装；只使用该仓库或用户明确指定的副本，不运行其他来源的脚本。

目标：安装本地 stdio MCP 服务，不启动 HTTP 端口，不需要 API Key，不部署云服务。

## 执行

1. 已有项目目录就复用；没有则克隆 `https://github.com/HarryGua/gym-equipment-assistant` 到用户工作区。不要覆盖用户改动，不要执行重置或清理。
2. 检查 `node --version`。需要 Node.js 22+；缺失时说明并使用受信任的系统安装方式。
3. 在项目根目录运行：

   ```bash
   npm ci
   npm run install:local
   ```

   安装器会构建、生成当前机器配置并验证 MCP。失败时停止并报告错误，不要反复修改猜测。

4. 接入客户端：
   - **DSH**：使用 `dist/install/install-result.json` 的 `dshBundle`。有 `plugin_manager/install_bundle` 就安装或修复同名条目；没有该能力时，请用户在 **插件 → 添加插件** 选择此目录。不要手改 DSH profile 的 `package.json` 或 `cordis.patch.yml`。
   - **其他 MCP 客户端**：确认配置位置后，只合并 `dist/install/mcp.json` 中的 `gym_equipment`；Codex 使用 `dist/install/codex.config.toml`。修改前备份，保留其他服务器。

5. 安装后检查 `mcp__gym_equipment__resolve_equipment`、`get_equipment_guide`、`find_references`。当前会话没有新工具时，重新启用插件或新开会话。

完成后用简短中文报告：安装位置、是否成功、是否需要新开会话。不要索取 API Key，不要声称已完成未验证的客户端接入或技能安装。

更新时在保留用户改动的前提下更新仓库，再执行同一组命令。卸载时从客户端删除 `gym_equipment` 或移除 DSH 插件；删除项目目录前先征得用户确认。
