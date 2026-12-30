# 公开 API 与多模型接入

本文面向把服务部署到公网后，接入豆包、DeepSeek、OpenAI、Claude、自定义 Agent 或其他模型的开发者。**当前尚未部署公共域名**；示例中的 `https://YOUR_DOMAIN` 需替换为实际上线地址。

## 1. 协议选择

| 客户端能力 | 推荐方式 |
|---|---|
| 支持远程 MCP / Streamable HTTP | 直接连接 `https://YOUR_DOMAIN/mcp` |
| 支持 OpenAPI / 自定义 HTTP 工具 | 导入 `https://YOUR_DOMAIN/openapi.json` |
| 支持 OpenAI 风格 `tools` / function calling | 使用 [configs/openai-function-tools.json](../configs/openai-function-tools.json)，自行执行 HTTP 请求 |
| 只会上传文件或阅读知识库 | 导出 JSON/Markdown 后上传；这不是实时 API 接入 |
| 无工具调用能力的模型 | 不能让它自动查询；由程序先调用 API，再把结果放进对话上下文 |

不存在“所有模型填入同一地址就自动可用”的保证。图片理解、工具调用、结构化输出、跨域和鉴权支持均取决于具体模型与宿主。

## 2. 认证与公开只读

服务支持两种模式：

- **匿名公开只读**：`ALLOW_ANONYMOUS_READONLY=true`。无需 Token，仍受每 IP 限流。
- **令牌模式**：设置长随机 `MCP_AUTH_TOKEN`，匿名模式关闭。请求带 `Authorization: Bearer <TOKEN>`。

无论哪种模式，都没有图片上传、数据修改、用户系统或训练任务接口。生产环境建议在反向代理或 API 网关增加 WAF、集中限流、审计和配额。

## 3. 调用示例

列出已收录器械：

```bash
curl https://YOUR_DOMAIN/v1/equipment \
  -H "Authorization: Bearer $GYM_TOKEN"
```

解析图片模型观察到的文字与结构：

```bash
curl https://YOUR_DOMAIN/v1/tools/resolve_equipment \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GYM_TOKEN" \
  -d '{
    "ocr_text": "LAT PULLDOWN",
    "visual_features": ["头顶钢线", "大腿压垫", "坐姿"],
    "limit": 3
  }'
```

获取 5 步速查：

```bash
curl https://YOUR_DOMAIN/v1/tools/get_equipment_guide \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GYM_TOKEN" \
  -d '{"equipment_id":"lat_pulldown","mode":"quick","locale":"zh-CN"}'
```

只看已核实的具体参考：

```bash
curl https://YOUR_DOMAIN/v1/tools/find_references \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GYM_TOKEN" \
  -d '{"equipment_id":"lat_pulldown","include_search_entries":false,"verified_only":true}'
```

匿名模式可省略 Authorization 头。REST 返回的业务对象与 MCP `structuredContent` 相同；参数错误通常为 `400`，未知器械为 `404`，限流为 `429`。

## 4. 图片对话的正确链路

```text
用户上传图片
  → 宿主的视觉模型观察名称/OCR/结构
  → 模型调用 resolve_equipment
  → 证据不足时给候选或请求补拍
  → 用户确认 equipment_id
  → get_equipment_guide
  → find_references
```

不要把图片 URL 或二进制传给这三个工具；当前服务不抓取图片、不执行 OCR，也不调用外部视觉模型。

## 5. 远程 MCP 配置

支持 Streamable HTTP 的客户端可使用：

```json
{
  "mcpServers": {
    "gym_equipment": {
      "type": "streamable-http",
      "url": "https://YOUR_DOMAIN/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

匿名公开模式可删除 `headers`。豆包插件还需要 `plugin.json`、Skill 和展示资源；不同客户端的配置字段可能不同，以各平台当前文档为准。真实 Token 不要写入会公开的 Git 文件或上传发布的插件包。

## 6. OpenAI 风格 function calling

运行 `npm run export:tools` 可从同一 Zod 契约重新生成工具数组，避免 MCP 与 HTTP 文档漂移。

模型返回工具调用后，由你的后端执行：

```text
POST /v1/tools/<function.name>
Body = JSON.parse(function.arguments)
```

再把 HTTP JSON 作为 tool 消息交回模型。不要让浏览器长期保存私有 Token；纯前端公开应用若必须跨域调用，建议只使用匿名只读模式，并在网关配置更严格的 Origin、配额和防滥用策略。

## 7. 公开上线前必须决定

1. **代码许可证**：例如 Apache-2.0、MIT 或 AGPL-3.0，需结合是否希望他人托管和修改后开源。
2. **结构化数据许可证**：例如 CC BY 4.0 或 CC0；数据库权利和 AI 生成内容的适用性需按所在法域判断。
3. **名称、商标与参考内容**：器械品牌名称仅用于指称；外部网页/视频/手册权利仍归原作者，本服务只返回链接。
4. **隐私与日志**：默认不接收图片，但查询文字仍可能被记录；公网部署应制定日志保留和脱敏策略。
5. **内容安全**：指南仍是草稿，正式公开前应由教练按具体型号审核，并建立纠错、失效链接和紧急下架流程。
