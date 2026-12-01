# Web Slide 工作台与通用示例底板（`html2ppt-web-slide`）

> **发布状态：** `html2ppt-web-slide` 已正式结束内测并公开发布！本目录包含完整的通用示例底板（原 HTML 模板的功能拓展版）、本地导出与素材整理脚本、制作方法总结与调试参考稿。配套详细使用说明请查阅 [`../html2ppt-web-slide-docs/`](../html2ppt-web-slide-docs/README.md)。

Web Slide 是面向科研组会、学术答辩和正式汇报的 HTML 幻灯片工作台。它把 AI 内容加工、浏览器人工精修、演讲备注以及 PDF／PPTX 交付组织在同一套流程中：先确定大纲和逐页结构，再使用模块化页面编辑文字、表格、公式、图片与版式，最后人工审核并导出。

![Web Slide 多页工作台](assets/workbench-overview.png)

---

## 只下载这一个包（推荐）

如果你不需要仓库里的历史学校模板和文档源文件，**不要点击 GitHub 首页的 `Code → Download ZIP`（会打包整个仓库）**，请直接按以下任一方式单独获取本交付包：

### 方式一：直接下载 Release 独立包（无需 Git）

1. 直接下载：**[html2ppt-web-slide.zip（v2.0.0）](https://github.com/lbsun1999/web-slide/releases/download/v2.0.0/html2ppt-web-slide.zip)**（或前往 [Releases 页面](https://github.com/lbsun1999/web-slide/releases) 在 `v2.0.0` 的 **Assets** 中下载 `html2ppt-web-slide.zip`，不要下载 `Source code (zip)`）。
2. 将压缩包解压到任意本地文件夹（路径建议避免特殊符号）。

### 方式二：用 Git 稀疏检出只拉取本目录

```powershell
git clone --depth 1 --filter=blob:none --sparse https://github.com/lbsun1999/web-slide.git html2ppt-web-slide-only
cd html2ppt-web-slide-only
git sparse-checkout set html2ppt-web-slide
```

---

## 交付包文件说明

| 文件 / 目录 | 说明 |
| --- | --- |
| `WebSlide_通用示例底板.html` | **核心工作台与 21 页通用示例底板**（含封面、目录、空白页、简历、图文排版、时间轴、公式、表格、参考文献等） |
| `WebSlide_制作方法总结.html` | 科研 HTML 演示稿的设计原则、排版规范、控件逻辑与动效方法总结（浏览器直接打开阅读） |
| `WebSlide_文本块控件调试.html` | 文本块样式（A1–A3 / B1–B3 / C1–C3）切换与控件调试参考稿 |
| `assert/` | 图片与占位素材目录（默认含 `brand_logo.png`、`头像占位.svg`；按本项目约定拼写为 `assert`） |
| `scripts/` | 本地工作台服务、素材整理与 PDF / 可编辑 PPTX 导出脚本 |
| `export-config.json` | 导出配置，指定默认 HTML 文件名（`WebSlide_通用示例底板.html`）与服务端口（`4318`） |
| `package.json` / `package-lock.json` | 导出脚本锁定的 Node.js 依赖清单（`playwright-core`、`pptxgenjs`、`jszip`） |
| `启动导出服务.cmd` | Windows 一键启动本地工作台与导出服务（首次运行会自动安装缺失依赖） |
| `整理素材.cmd` | 将保存后的 HTML 中新增的 base64 内嵌媒体提取到 `assert/` 并更新 `assert/路径索引.json` |
| `重新导出PDF和PPTX.cmd` | 直接将当前保存的 HTML 导出为同名 `.pdf` 与 `.pptx` |
| `使用说明.txt` | 随包附带的纯文本速查说明 |
| `index.html` / `assets/` | 本目录的网页介绍页与展示截图（可直接用浏览器打开 `index.html` 浏览介绍） |

---

## 快速上手

### 1. 离线编辑与放映（零依赖）

1. 直接用 **Chrome** 或 **Edge** 打开 `WebSlide_通用示例底板.html`。
2. 在工作台内可进行大纲导入、页面增删排序、文字/表格/公式/媒体编辑、网格对齐和全屏/演讲者双窗口放映。
3. **保存修改**：浏览器编辑后不会自动写回磁盘文件，请点击工具栏“保存 HTML”或“另存 HTML”覆盖或保存到本目录（保持与 `assert/` 同级；若移至其他目录，请一并复制 `assert/`）。

### 2. 新增或替换图片后整理素材

在浏览器上传新图片并保存 HTML 后，图片会暂时以 base64 形式内嵌在 HTML 中。双击运行 **`整理素材.cmd`**（或运行 `node scripts/prepare-assets.mjs`）：
- 自动将新增媒体按内容哈希去重写入 `assert/`；
- 将 HTML 中的内嵌数据替换为相对路径引用，并生成/更新 `assert/路径索引.json`；
- 整理完成后请刷新或重新打开 HTML，再继续编辑，避免旧标签页重新写回内嵌数据。

### 3. 导出 16:9 PDF 与可编辑 PPTX

- **环境要求**：**Node.js 20.10+** 与本地 **Chrome / Edge**（导出脚本复用本机浏览器，不下载额外浏览器）。
- **首次启动**：双击 **`启动导出服务.cmd`**。若当前目录尚无 `node_modules/`，脚本会自动执行 `npm ci --no-audit --no-fund` 安装依赖，然后启动 `http://127.0.0.1:4318` 并自动在浏览器中打开工作台。
- **方式 A（工作台导出）**：保持服务窗口开启，在浏览器工作台中点击导出即可下载 PDF 或可编辑 PPTX；若从直接双击打开的 `file://` 页面点击导出，按提示将当前文稿传送至本地工作台后导出。
- **方式 B（批量重导）**：先保存 HTML 到本目录，再双击 **`重新导出PDF和PPTX.cmd`**，将在同目录生成同名 `.pdf` 与 `.pptx`。
- 如果重命名了底板 HTML，请同步修改 `export-config.json` 中的 `document` 字段。

---

## 配套详细文档

`html2ppt-web-slide-docs/` 目录下的全部文档均与本底板适配，建议配合阅读：

- [使用指南](../html2ppt-web-slide-docs/docs/使用指南.md)
- [AI 协作工作流](../html2ppt-web-slide-docs/docs/AI协作工作流.md)
- [工作台控件说明](../html2ppt-web-slide-docs/docs/工作台控件说明.md)
- [大纲格式说明](../html2ppt-web-slide-docs/docs/大纲格式说明.md)
- [版式与内容规范](../html2ppt-web-slide-docs/docs/版式与内容规范.md)
- [交互教程说明](../html2ppt-web-slide-docs/docs/交互教程说明.md)
- [放映与备注](../html2ppt-web-slide-docs/docs/放映与备注.md)
- [导出与排障](../html2ppt-web-slide-docs/docs/导出与排障.md)
- [当前限制与人工审核](../html2ppt-web-slide-docs/docs/当前限制与人工审核.md)

## 使用边界与联系

- PPTX 导出已尽量保留可编辑文本框、列表、图片、表格与公式对象，但不同 Office / WPS 环境仍可能存在字体替代、颜色或标点断行差异，正式交付前请人工逐页复核。
- 问题反馈、定制或合作联系：[byliao@xs.ustb.edu.cn](mailto:byliao@xs.ustb.edu.cn)。
