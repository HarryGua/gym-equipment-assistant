# 腾讯云轻量服务器上线步骤

目标：把本项目部署为 `https://你的API子域名/mcp` 和 `https://你的API子域名/openapi.json`。

## 1. 购买服务器

在腾讯云选择 **轻量应用服务器 Lighthouse**，不是 CVM，也不是购买数据库。

- 地域：**中国香港**（若香港套餐不合适，再比较新加坡；创建后不能更换地域）。
- 镜像：**Ubuntu 24.04 LTS**（若控制台只有 22.04 LTS，也可以）。
- 套餐：**2 核 2G、40–60 GB SSD** 左右；确认带宽、月流量和超额费用。
- 登录方式：优先 **SSH 密钥**；若使用控制台临时登录，可先按向导设置密码。不要把密码或私钥发给 AI。
- 时长：先按月或可接受的年付方案，确认续费价，不必为新用户优惠盲目买多年。

腾讯云说明：

- [地域与网络连通性](https://cloud.tencent.com/document/product/1207/50103)：香港地域可选，跨境质量受运营商线路影响。
- [使用限制/备案](https://cloud.tencent.com/document/product/1207/44376)：仅中国内地地域对外提供网站或 App 服务需要备案。
- [快速创建 Linux 实例](https://cloud.tencent.com/document/product/1207/44548)。

## 2. 配置防火墙

进入实例详情 → **防火墙**，确认/添加：

| 应用类型 | 协议 | 端口 | 来源 | 用途 |
|---|---|---|---|---|
| Linux 登录 | TCP | 22 | 尽量限制为你的固定 IP；临时用可保持默认但应使用密钥 | SSH |
| HTTP | TCP | 80 | `0.0.0.0/0` | Caddy 证书申请与 HTTP→HTTPS |
| HTTPS | TCP | 443 | `0.0.0.0/0` | MCP/API |
| 自定义 | TCP | 3000 | **不要添加公网放行** | 仅服务器内 Caddy 访问 API |

轻量服务器 Linux 镜像通常默认放通 22、80 和 Ping；仍需确认 443。参考[防火墙管理](https://cloud.tencent.com/document/product/1207/44577)和[防火墙应用案例](https://cloud.tencent.com/document/product/1207/136745)。

## 3. 配置域名解析

在域名的 DNS 服务商处添加：

```text
记录类型：A
主机记录：gym（即 gym.你的域名；也可用 api）
记录值：服务器公网 IPv4
解析线路：默认
TTL：600 或默认
```

如果域名 DNS 已托管在腾讯云/DNSPod，在 **DNSPod 控制台 → 我的域名 → 添加记录**。若 DNS 在阿里云、Cloudflare 等，就在对应平台添加，不必把域名转入腾讯云。

- 不要先开启 Cloudflare 代理的小云朵；先用“仅 DNS”完成 Caddy 证书申请，成功后再评估代理。
- 如果使用 IPv6，需另加 AAAA，并确认模型平台支持 IPv6；首版优先 IPv4。
- 域名实名状态必须正常，否则可能被暂停解析。

在本机验证（把域名替换为实际值）：

```powershell
nslookup gym.example.com
```

返回的地址应是你的服务器公网 IPv4。

## 4. 连接服务器并安装 Docker

可使用腾讯云控制台的 **OrcaTerm/登录**，也可在本机 PowerShell 使用 SSH：

```powershell
ssh ubuntu@服务器公网IP
```

部分镜像用户名为 `root`，以控制台说明为准。登录后执行：

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2
sudo systemctl enable --now docker
sudo docker --version
sudo docker compose version
```

如果 `docker-compose-v2` 在你的 Ubuntu 版本中找不到，先不要反复换命令；把报错发来，再按 Docker 官方仓库方式安装 Compose 插件。

## 5. 上传部署包

在项目目录使用发布包 `release/gym-equipment-assistant-0.2.0.tar.gz`（或 `.zip`）。在本机 PowerShell 执行：

```powershell
scp release/gym-equipment-assistant-0.2.0.tar.gz ubuntu@服务器公网IP:/tmp/
```

若控制台提供文件上传，也可以直接上传到 `/tmp/`。然后回到服务器：

```bash
sudo mkdir -p /opt/gym-assistant
sudo tar -xzf /tmp/gym-equipment-assistant-0.2.0.tar.gz -C /opt/gym-assistant
sudo chown -R "$USER":"$USER" /opt/gym-assistant
cd /opt/gym-assistant
cp deploy/.env.example deploy/.env
nano deploy/.env
```

在 `deploy/.env` 中至少修改：

```dotenv
DOMAIN=gym.你的实际域名
ALLOW_ANONYMOUS_READONLY=true
RATE_LIMIT_PER_MINUTE=120
MCP_AUTH_TOKEN=
```

若只允许持令牌访问，则改为 `false` 并设置长随机 `MCP_AUTH_TOKEN`。匿名公开模式不需要令牌。

## 6. 构建并启动

```bash
cd /opt/gym-assistant
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml ps
sudo docker compose --env-file deploy/.env -f deploy/compose.yaml logs --tail=80 gym-api
```

首次构建需要下载 Node 依赖。Caddy 会在 DNS 已指向服务器且 80/443 可达时自动申请 HTTPS 证书。

## 7. 外部验收

在本机 PowerShell：

```powershell
Invoke-RestMethod https://gym.你的域名/health
Invoke-RestMethod https://gym.你的域名/v1/equipment
Invoke-RestMethod https://gym.你的域名/openapi.json
```

再检查：

- `https://gym.你的域名/llms.txt` 能打开；
- `https://gym.你的域名/mcp` 可被远程 MCP 客户端初始化；
- 三个工具调用正常；
- 未开放公网 3000；
- 重启服务器后 `restart: unless-stopped` 能自动恢复容器。

## 8. 给其他模型使用

上线后把 `https://gym.你的域名/mcp` 填入支持远程 MCP 的客户端；OpenAPI 地址为 `https://gym.你的域名/openapi.json`。豆包还需要生成并上传插件包，不能只在普通聊天框粘贴 URL。

不要把服务器密码、SSH 私钥、腾讯云 SecretId/SecretKey 或真实 Token 发给 AI、提交到 Git 或写入公开插件包。
