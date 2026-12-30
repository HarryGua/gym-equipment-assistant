# 公网部署清单

## 最快的通用路径：一台 Linux 服务器 + Docker + Caddy

前提：

- 域名 A/AAAA 记录指向服务器；
- 开放 80/443，SSH 仅保留必要来源；
- 已安装 Docker 与 Compose；
- 了解服务器防火墙和自动安全更新。

步骤：

```bash
git clone <你的私有或公开仓库地址> gym-assistant
cd gym-assistant
cp deploy/.env.example deploy/.env
# 编辑 deploy/.env：DOMAIN、是否匿名、限流和可选令牌
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
docker compose --env-file deploy/.env -f deploy/compose.yaml ps
curl https://你的域名/health
curl https://你的域名/openapi.json
```

Compose 中 API 不直接发布宿主机端口，只有 Caddy 暴露 80/443；API 容器以非 root `node` 用户运行、根文件系统只读并关闭权限提升。Caddy 自动申请和续期 HTTPS 证书。

更新：

```bash
git pull
docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
```

备份版本化 `data/` 即可；服务本身无数据库。Caddy 证书数据在 named volume 中，可按实际备份策略处理。

## 云托管平台

也可使用支持 Node.js 22 或 Docker 的云平台。配置：

- 构建命令：`npm ci && npm run build`
- 启动命令：`node dist/src/http-server.js`
- 端口：读取 `PORT`
- 健康检查：`/health`
- 环境变量：见下表
- 持久磁盘：不需要；数据随镜像/发布包更新

如果平台自动处理 HTTPS 和负载均衡，通常不需要 Compose 中的 Caddy。确保平台健康检查使用 HTTPS 或内部 HTTP 的 `/health`，并将代理真实客户端 IP 的方式与 `TRUST_PROXY` 对齐。

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `HOST` | `127.0.0.1` | 容器内设为 `0.0.0.0` |
| `PORT` | `3000` | HTTP 端口 |
| `MCP_AUTH_TOKEN` | 空 | 私有/令牌模式的 Bearer 密钥；至少 32 字节随机值 |
| `ALLOW_ANONYMOUS_READONLY` | `false` | `true` 时公开只读，无需令牌 |
| `RATE_LIMIT_PER_MINUTE` | `120` | 每 IP 每分钟请求数；`0` 关闭，不建议公网关闭 |
| `TRUST_PROXY` | `false` | 仅在可信反向代理后设为 `true`，按 `TRUST_PROXY_HOPS` 从右侧取 XFF 地址 |
| `TRUST_PROXY_HOPS` | `1` | 可信代理跳数；从 XFF 右侧选择第 N 个地址。仅在无法由代理覆盖 XFF 时按实际拓扑调整 |
| `CORS_ALLOW_ORIGIN` | `*` | 默认允许浏览器跨域只读调用；私有部署可设为具体 Origin |

非回环绑定必须设置令牌或显式开启匿名模式。匿名公网模式还必须显式配置 `RATE_LIMIT_PER_MINUTE`。

## 上线验收

```powershell
npm run typecheck
npm test
npm run validate:data
npm run build
```

上线后从服务器外部验证：

- `https://域名/health` 返回 200；
- `/openapi.json` 可访问且能导入目标客户端；
- `/mcp` 完成 MCP initialize 和 `tools/list`；
- 三个 REST 工具均返回预期结构；
- 错误令牌返回 401，超频返回 429；
- HTTP 自动跳转 HTTPS，证书有效；
- 从公网不能直接访问容器 3000 端口；
- 重启容器后服务自动恢复。

## 多副本与规模

当前限流是**单进程内存版**，重启清空，多副本之间不共享。多实例、Serverless 或高流量上线时，应在网关使用集中限流，并考虑 Redis 共享计数。OpenAPI、器械列表和部分只读响应可由 CDN 缓存；工具 POST 默认不缓存。

`TRUST_PROXY=true` 只适用于 API 端口无法被公网直接访问、且入口代理会清洗/覆盖 XFF 或按拓扑追加 XFF 的情况。若攻击者能直连 API，或代理盲目转发任意 XFF，限流键仍可能被伪造。Compose 的 Caddy 配置将 XFF 设为直连客户端地址；其他网关应先验证这一行为。

日志当前只记录错误到标准错误，不记录每次查询。平台若启用访问日志，应避免记录 Authorization 头，并制定合理保留期。
