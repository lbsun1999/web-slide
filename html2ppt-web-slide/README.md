# Web Slide 工作台与通用示例底板（`html2ppt-web-slide`）

> **发布状态：** `html2ppt-web-slide`（原 HTML 模板的功能拓展版）已正式公开发布！本目录包含完整的通用示例底板、完整图文使用说明（[`使用说明.md`](使用说明.md)）、制作方法总结（[`WebSlide_制作方法总结.md`](WebSlide_制作方法总结.md) / `WebSlide_制作方法总结.html`）、调试参考稿及本地导出与素材整理脚本。

Web Slide 是面向科研组会、学术答辩和正式汇报的 HTML 幻灯片工作台。它把 AI 内容加工、浏览器人工精修、演讲备注以及 PDF／可编辑 PPTX 交付组织在同一套流程中：先确定大纲和逐页结构，再使用模块化页面编辑文字、边距、表格、公式、图片与版式，最后人工审核并导出。

![Web Slide 多页工作台](assets/workbench-overview.png)

---

## 只下载这一个包（推荐）

如果你不需要仓库里的历史学校模板，**不要点击 GitHub 首页的 `Code → Download ZIP`（会打包整个仓库）**，请直接按以下任一方式单独获取本交付包：

### 方式一：直接下载 Release 独立包（无需 Git）

1. 直接下载：**[html2ppt-web-slide.zip（v2.0.0）](https://github.com/lbsun1999/web-slide/releases/download/v2.0.0/html2ppt-web-slide.zip)**（或前往 [Releases 页面](https://github.com/lbsun1999/web-slide/releases) 在 `v2.0.0` 的 **Assets** 中下载 `html2ppt-web-slide.zip`，不要下载 `Source code (zip)`）。
2. 将压缩包解压到任意本地文件夹。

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
| [`使用说明.md`](使用说明.md) | **完整图文使用说明**（涵盖文件结构、AI 协作、大纲格式、控件详解、版式规范、放映与导出排障） |
| [`WebSlide_制作方法总结.md`](WebSlide_制作方法总结.md) / `WebSlide_制作方法总结.html` | 科研 HTML 演示稿的设计原则、叙事逻辑、控件设计与动效规范总结 |
| `WebSlide_文本块控件调试.html` | 文本块样式（A1–A3 / B1–B3 / C1–C3）切换与控件调试参考稿 |
| `assert/` | 图片与占位素材目录（默认含 `brand_logo.png`、`头像占位.svg`；按本项目约定拼写为 `assert`） |
| `assets/` | 文档与介绍页使用的工作台界面和 PPTX 导出截图 |
| `scripts/` | 本地工作台服务、素材整理与 PDF / 可编辑 PPTX 导出脚本 |
| `export-config.json` | 导出配置，指定默认 HTML 文件名（`WebSlide_通用示例底板.html`）与服务端口（`4318`） |
| `package.json` / `package-lock.json` | 导出脚本锁定的 Node.js 依赖清单（`playwright-core`、`pptxgenjs`、`jszip`） |
| `启动导出服务.cmd` | Windows 一键启动本地工作台与导出服务（首次运行会自动安装缺失依赖） |
| `整理素材.cmd` | 将保存后的 HTML 中新增的 base64 内嵌媒体提取到 `assert/` 并更新 `assert/路径索引.json` |
| `重新导出PDF和PPTX.cmd` | 直接将当前保存的 HTML 导出为同名 `.pdf` 与 `.pptx` |
| `index.html` | 本地网页介绍页（可直接用浏览器打开） |

---

## 快速上手

### 1. 离线编辑与放映（零依赖）

1. 直接用 **Chrome** 或 **Edge** 打开 `WebSlide_通用示例底板.html`。
2. 在“编辑文字”模式下，可直接在顶部工具栏及右侧面板修改字号、颜色、段落对齐以及**文本边距（四周同距 / 对向等距 / 四向独立）**与行距/段后距，微调左右边距可有效避免末行孤儿字。
3. **保存修改**：浏览器编辑不会自动写回本地文件，请点击工具栏“保存 HTML”或“另存为”保存到本目录（保持与 `assert/` 同级）。

### 2. 新增或替换图片后整理素材

在浏览器上传新图片并保存 HTML 后，双击运行 **`整理素材.cmd`**（或运行 `node scripts/prepare-assets.mjs`），脚本会自动将新增媒体按内容哈希去重写入 `assert/` 并更新 `assert/路径索引.json`。整理完成后请刷新或重新打开 HTML 再继续编辑。

### 3. 导出 16:9 PDF 与可编辑 PPTX

- **环境要求**：**Node.js 20.10+** 与本地 **Chrome / Edge**（导出脚本复用本机浏览器，不下载额外浏览器）。
- **首次启动**：双击 **`启动导出服务.cmd`**，首次运行若缺少 `node_modules/` 会自动执行 `npm ci --no-audit --no-fund`，随后启动 `http://127.0.0.1:4318` 并在浏览器打开工作台。
- **批量重导**：将修改保存回本目录后，双击 **`重新导出PDF和PPTX.cmd`**，即可在同目录生成同名 `.pdf` 与可编辑 `.pptx`。

> 更详细的操作步骤、大纲语法、版式规范与常见问题排查请阅读 [**完整使用说明 `使用说明.md`**](使用说明.md)。

## 使用边界与联系

- PPTX 导出已尽量保留可编辑文本框、列表、图片、表格与公式对象，但不同 Office / WPS 环境仍可能存在字体替代、颜色或标点断行差异，正式交付前请人工逐页复核。
- 问题反馈、定制或合作联系：[byliao@xs.ustb.edu.cn](mailto:byliao@xs.ustb.edu.cn)。
