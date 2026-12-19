<p align="center"><img src="docs/icon.svg" width="64" alt=""></p>
<h1 align="center">陶仙居门店海报与小红书图文</h1>

[打开设计工作台](https://poster.citygenius.top/) · [数命平台总站](https://hub.citygenius.top/) · [演示视频](https://c.wss.ink/f/ugjxq2199t7)（有效至 2026 年 12 月 26 日） · [架构图](docs/architecture.png)

![陶仙居门店海报与小红书图文架构图](docs/architecture.png)

## 多人同时访问

海报和文案版本保存在当前浏览器中，同一浏览器的多个标签页可能互相覆盖。请分设备编辑，完成后及时导出。图片文字识别一次只处理一张，遇忙请稍后重试。

## 门店海报和菜单

[全部图片及印刷文件](public/exports/)

| 作品 | 成品尺寸 | 可编辑源稿 | 印刷文件 |
| --- | --- | --- | --- |
| 一碗鱼籽，满口鲜香 | A2 竖版，420 × 594 mm | [SVG](public/artworks/poster-1.svg) | [PDF](public/exports/poster-1-a2.pdf) |
| 今天，好好吃碗面 | A2 竖版，420 × 594 mm | [SVG](public/artworks/poster-2.svg) | [PDF](public/exports/poster-2-a2.pdf) |
| 陶仙居新菜单 | A3 竖版，297 × 420 mm | [SVG](public/artworks/menu.svg) | [PDF](public/exports/menu-a3.pdf) |

三份设计另附 300 dpi 的 PNG 文件。印刷前可在工作台调整菜名和价格，按印厂要求设置出血。

## 小红书图文

[查看 6 张图和对应文案](docs/图文.md)。图片尺寸为 1242 × 1656 像素，依次展示封面、鱼籽细节、拌面过程、午餐场景、菜单和到店邀请。每张图配有标题、正文和话题。

## 图片标识

生成图片带有“AI生成”标识，海报和菜单的 SVG 源稿也写入了标识信息。详见[图片标识清单](public/exports/ai-labels.json)。

## 操作截图

[创作工作台](docs/screenshots/01-blank-start.png) · [海报](docs/screenshots/02-a2-poster-compliance.png) · [版本切换](docs/screenshots/03-multi-turn-versions.png) · [菜单](docs/screenshots/04-a3-menu-render.png) · [图文预览](docs/screenshots/05-xhs-and-mobile-shop.png)

## 本地运行

使用 Node.js 24，在仓库根目录执行：

```bash
npm install
npm run build
bash start.sh
```

打开[本地工作台](http://127.0.0.1:4180/studio?agent=20)。运行测试用 `npm test`，检查代码用 `npm run lint`。在线生成文案需在服务端配置 `OPENDESIGN_API_KEY`。

[交互架构图](docs/architecture.html) · [网页](src/) · [接口](server/) · [业务模块](agents/) · [测试](test/)
