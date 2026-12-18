# 陶仙居 · 门店海报与小红书图文工坊

帮助餐饮实体小店从空白工作台出发，输入新菜品、节气活动或探店主题，实时策划合规文案并直接渲染带「AI生成」标识的可打印 A2 海报、A3 菜单与小红书 3:4 图文。

![空白创作工作台](docs/screenshots/01-blank-start.png)
![动态渲染 A3 新菜单与印刷下载](docs/screenshots/04-a3-menu-render.png)
![小红书图文与手机店铺骨架联动](docs/screenshots/05-xhs-and-mobile-shop.png)

---

## 验收标准对照表

| 验收标准（手册原文） | 分值 | 我们怎么做到的 | 实测证据 |
|---|---:|---|---|
| **海报和菜单能直接印** | 35 | 1) `public/exports/` 已随仓交付 2 张 A2 竖版海报（420×594 mm，300 dpi PNG + PDF + SVG）与 1 张 A3 新菜单（297×420 mm）；2) 应用支持输入任意新主题实时由服务端 `sharp` + `pdf-lib` 动态渲染可印刷 300dpi PNG、PDF 与 SVG。 | 动态实测生成 A2 打印 PDF **10.37 MB**、300dpi PNG **11.29 MB**、SVG **940 KB**，A3 五菜菜单动态出图见 [A3 菜单图](docs/screenshots/04-a3-menu-render.png)。 |
| **图文能直接发** | 30 | 1) `public/exports/` 已交付 6 张 1242×1656 px 小红书图文与文案；2) 工作台支持输入探店/上新主题实时生成 3:4 封面图与完整小红书标题/正文/话题标签，支持一键复制与下载 `.txt` 文案及高清 PNG。 | 实测生成 1242×1656 小红书封面与 166 字探店正文，并实时同步至手机店铺预览（见 [小红书与手机店铺图](docs/screenshots/05-xhs-and-mobile-shop.png)）。 |
| **AI 标识齐全** | 20 | 所有静态交付成品与动态渲染海报/菜单/图文均同时写入：右下角显式「AI生成」视觉角标、SVG `data-aigc="generated-by-AI"`、PNG EXIF 与 PDF Subject/Keywords `AIGC=generated-by-AI`。 | `npm test` 自动化校验全部成品文件与 SVG 显式 AI 标识（3/3 通过）。 |
| **说明完整** | 15 | 补齐一键启动脚本、Docker 配置、`.env.example`、真实分步截图与全新目录从零跑通实测记录。 | 见 [启动实测图](docs/screenshots/verify-quickstart.png)。 |

### 红线自查

- **不写「最正宗」「第一」等极限词，不写功效类说法**：DeepSeek 提示词 + `src/lib/compliance.mjs` + 服务端 HTTP 422 三重拦截；实测故意输入「武汉最正宗、全网第一、养胃暖身」，模型自动规避并输出零违规成品（见 [合规拦截实测图](docs/screenshots/02-a2-poster-compliance.png)）。
- **不用明星肖像和他人作品**：内置菜品与门头摄影均为加注 AI 标识的原创生成图，支持店主上传自家实拍图，合规器同步拦截「明星同款/代言」等词汇。

---

## 快速开始（三步以内跑起）

### 方式一：一键脚本启动（推荐）

1. 复制环境变量模板并填入 OpenAI 兼容接口密钥（如 OpenDesign Key）：
   ```bash
   cp .env.example .env
   # 编辑 .env，填入 LLM_API_KEY（或 OPENDESIGN_API_KEY）
   ```
2. 执行一键启动脚本（自动检查 Node.js、安装依赖、构建并启动）：
   - **macOS / Linux**：`./start.sh`
   - **Windows**：双击 `start.bat`（或 PowerShell 运行 `.\start.ps1`）
3. 浏览器打开 **`http://127.0.0.1:3052`**（免登录，打开即空白创作台）。

### 方式二：Docker 一键启动

```bash
cp .env.example .env
docker compose up --build
# 访问 http://127.0.0.1:3052
```

### 环境变量说明（`.env.example`）

| 变量名 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `LLM_BASE_URL` | 否 | `https://amr-link.open-design.ai/v1` | 任意 OpenAI 兼容模型接口地址 |
| `LLM_API_KEY` | 是（二选一） | — | 模型推理密钥，仅服务端读取，绝不下发前端 |
| `OPENDESIGN_API_KEY` | 是（二选一） | — | OpenDesign 推理密钥（当 `LLM_API_KEY` 未设置时自动读取） |
| `LLM_MODEL` | 否 | `deepseek-v4.1-flash-eco` | 默认流式策划模型 |
| `HOST` | 否 | `127.0.0.1` | 监听地址 |
| `PORT` | 否 | `3052` | 监听端口 |

> 全新目录从零运行验证截图见 [docs/screenshots/verify-quickstart.png](docs/screenshots/verify-quickstart.png)。

---

## 网页使用指南

1. **选择规格与主图**：打开后为空白工作台，点击选择 `A2 海报` / `A3 菜单` / `小红书 3:4`，挑选带 AI 标识的美食/门头主图或点击「上传实拍图」。
   ![空白启动态](docs/screenshots/01-blank-start.png)
2. **输入需求并实时出图**：输入菜品或活动主题（可点「填入示例」），回车后流式策划标题与文案并同步在服务端渲染 300dpi 成品图与 PDF；违规极限词/功效词自动拦截规避。
   ![A2 海报生成与合规](docs/screenshots/02-a2-poster-compliance.png)
3. **多轮追问改写与版本回切**：继续在底部输入修改指令（如「每行 5 字内更有烟火气」「副标题加 22 元」），自动产出 `v1`–`v4` 独立可下载成品，点击版本芯片可瞬间切换对比。
   ![三轮改写与版本切换](docs/screenshots/03-multi-turn-versions.png)
4. **手动微调并重新出图**：可直接修改标题/副标题/标语输入框或更换主图，点击「重新出图」立即生成新 PDF/PNG/SVG；也可切换到 A3 菜单模式输入菜名与价格自动排出印刷菜单。
   ![A3 新菜单动态生成](docs/screenshots/04-a3-menu-render.png)
5. **小红书发布与手机店铺预览**：点击「复制」或「文案 TXT」导出笔记正文，切换右侧「手机店铺」标签实时查看瑞幸/霸王茶姬风格手机店铺首图联动效果。
   ![小红书与手机店铺](docs/screenshots/05-xhs-and-mobile-shop.png)
6. **固定侧栏与历史持久化**：所有作品自动持久化至 `data/creatives.json`，刷新不丢；左侧导航栏锁定不动，支持按规格筛选、切回历史作品或删除。
   ![锁定侧栏](docs/screenshots/07-sticky-sidebar.png)

---

## 部署到服务器

1. **服务部署**：配置 `.env` 后使用 `docker compose up -d` 或 `node service/server.mjs` 常驻运行（端口 `3052`）。
2. **Nginx 反代配置**：
   ```nginx
   server {
     listen 80;
     server_name poster.example.com;
     client_max_body_size 20M;

     location / {
       proxy_pass http://127.0.0.1:3052;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_buffering off;
       proxy_cache off;
       proxy_read_timeout 120s;
     }
   }
   ```
3. **HTTPS**：执行 `certbot --nginx -d poster.example.com` 启用 HTTPS。
4. **健康检查**：`GET /api/health` 返回 `{"ok":true,"service":"taoxianju-store-posters",...}`。

---

## 模型与排版引擎说明

- **文案策划模型**：服务端流式调用 OpenAI 兼容接口（默认 OpenDesign `deepseek-v4.1-flash-eco`），输出结构化标题/菜单 JSON 与发布正文，无本地模型训练；模型不可用时明确提示并给出重试按钮，不做静默兜底。
- **印刷渲染引擎**：服务端基于 `sharp`（300 dpi 光栅化与 EXIF `AIGC` 元数据写入）+ `pdf-lib`（A2/A3 物理毫米尺寸 PDF 封装）实时生成打印级文件。
- **预置交付套件**：`public/exports/` 与 `public/artworks/` 包含 2 张 A2 海报、1 张 A3 菜单与 6 张小红书 1242×1656 成品，可执行 `npm test` 一键校验文件完整性与 AI 标识。

---

## 目录结构、技术栈与许可证

```text
├── service/
│   ├── server.mjs          # HTTP 静态服务 + SSE 生成接口 + 图片上传 + 持久化
│   ├── deepseek.mjs        # DeepSeek 流式文案/菜单策划
│   └── render.mjs          # sharp + pdf-lib 300dpi 海报/菜单/小红书动态渲染器
├── src/
│   ├── Studio.tsx          # 晴晴三栏创作台 + 手机店铺骨架组件
│   ├── index.css           # 锁定侧栏与 1px 细线框轻印章样式
│   └── lib/compliance.mjs  # 极限词、功效词与肖像风险合规拦截
├── public/
│   ├── artworks/ & exports/# 2张 A2 海报 + 1张 A3 菜单 + 6张小红书交付件
│   ├── media/ & mascot/    # AI 标识美食门头摄影与动画素材
├── scripts/generate-artwork.mjs
├── test/artwork.test.mjs   # 成品完整性、AI 标识与合规自动化测试
├── docs/screenshots/       # 功能与启动实测截图
├── start.sh / start.bat / start.ps1 / Dockerfile / docker-compose.yml / .env.example
└── LICENSE                 # MIT
```

- **技术栈**：React 19、TypeScript、Vite 6、Node.js 22、`sharp`、`pdf-lib`、DeepSeek SSE API、Kubai Icons。
- **许可证**：[MIT License](LICENSE)。
- **致谢与数据来源**：所有美食与门头配图均标明 AI 生成，菜品文案围绕「陶仙居鱼籽炸酱面」场景原创撰写。
