# 健身器械助手开发约定

- 用户要求安装本项目或发来仓库地址时，优先读取并执行根目录 `INSTALL.md`，不要要求用户复制长提示词，也不要先通读 `docs/` 中的历史方案。
- 技术栈：TypeScript、Node.js 22、JSON Schema、版本化 JSON、MCP SDK。
- `core/` 是唯一业务实现；CLI、MCP 和 HTTP 只做参数适配，不复制匹配或指南逻辑。
- 修改 `data/equipment.json` 后，如涉及完整指南，编辑 `data/guides.full.json`；运行 `node --import tsx scripts/build-data.ts` 重新生成 `guides.json` 和搜索入口，不要手工覆盖生成文件。
- 数据变更后运行 `npm run typecheck`、`npm test`、`npm run validate:data`。
- 不编造具体视频、手册、型号或校验状态。搜索入口必须保持 `is_search_entry=true, verified=false`。
- 图片必须保留原始 URL、作者、许可和 SHA-256；许可不明的图片只作本地内部测试，不随公开仓库分发。
- 教程是未经教练审核的通用草稿，不能表述成医疗、康复或个体化训练处方。
