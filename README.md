# web-slide

面向科研组会、学术汇报与答辩的 HTML 幻灯片工具与模板集合。使用 Chrome / Edge 即可离线查看、放映和编辑，并支持通过本地服务导出 16:9 PDF 与可编辑 PPTX。

> **当前状态：** 新一代功能拓展版工作台 [`html2ppt-web-slide/`](html2ppt-web-slide/) 已结束内测并**正式公开发布**（当前版本 `v2.0.0`），现已交付完整通用示例底板、制作方法总结及本地导出工具链，配套说明见 [`html2ppt-web-slide-docs/`](html2ppt-web-slide-docs/)。早期学校独立模板（`web-slide-ustb/`、`web-slide-lntu/`）已停止功能维护，仅作为历史示例保留。

## 版本与目录说明

| 目录 | 定位 | 状态 | 使用入口 |
| --- | --- | --- | --- |
| [html2ppt-web-slide](html2ppt-web-slide/) | 新版工作台与通用示例底板（HTML 功能拓展版） | **已公开发布（主推）** | [独立说明](html2ppt-web-slide/README.md) · [直接下载 ZIP](https://github.com/lbsun1999/web-slide/releases/download/v2.0.0/html2ppt-web-slide.zip) |
| [html2ppt-web-slide-docs](html2ppt-web-slide-docs/) | 工作台与底板配套使用文档中心 | **与新版底板适配** | [文档目录](html2ppt-web-slide-docs/README.md) |
| [web-slide-ustb](web-slide-ustb/) | 北京科技大学早期学校模板 | 历史版本（停止维护） | [独立 README](web-slide-ustb/README.md) |
| [web-slide-lntu](web-slide-lntu/) | 辽宁工程技术大学早期学校模板 | 历史版本（停止维护） | [独立 README](web-slide-lntu/README.md) |

---

## 首推：单独下载 `html2ppt-web-slide`（无需下载整仓）

GitHub 的 **Code → Download ZIP** 会打包整个仓库（包含早期学校模板与文档截图）。**如果你只需要使用新版 Web Slide 工作台与通用示例底板，建议只下载 Release 中的独立压缩包：**

### 方式一：直接下载 Release 独立包（推荐，无需 Git）

1. 下载最新独立发行包：**[html2ppt-web-slide.zip（v2.0.0）](https://github.com/lbsun1999/web-slide/releases/download/v2.0.0/html2ppt-web-slide.zip)**（或前往 [Releases 页面](https://github.com/lbsun1999/web-slide/releases) 选择 `v2.0.0` 下的 `html2ppt-web-slide.zip`，**不要**下载 `Source code (zip)`）。
2. 解压到本地目录。
3. **离线编辑与放映**：直接用 Chrome / Edge 打开 `WebSlide_通用示例底板.html`。
4. **导出 PDF / 可编辑 PPTX 或整理新增图片**：先确认已安装 **Node.js 20.10+**，再双击 `启动导出服务.cmd`（首次运行会自动执行 `npm ci` 安装锁定依赖，不下载额外浏览器）。

> 详细文件清单与使用方式见 [`html2ppt-web-slide/README.md`](html2ppt-web-slide/README.md)，完整图文控件及排版规范见 [`html2ppt-web-slide-docs/`](html2ppt-web-slide-docs/README.md)。

### 方式二：用 Git 稀疏检出只获取 `html2ppt-web-slide`

如果希望后续通过 `git pull` 获取更新，可使用部分克隆与稀疏检出：

```powershell
git clone --depth 1 --filter=blob:none --sparse https://github.com/lbsun1999/web-slide.git html2ppt-web-slide-only
cd html2ppt-web-slide-only
git sparse-checkout set html2ppt-web-slide html2ppt-web-slide-docs
```

（若只需要底板本身而不含文档中心，可将最后一行改为 `git sparse-checkout set html2ppt-web-slide`。）

---

## 新版 `html2ppt-web-slide` 核心能力

相比早期学校 HTML 模板，新版功能拓展版在保留离线单文件编辑与 16:9 精准排版的优势上，增加了完整的模块化工作台能力：

- **大纲驱动建页**：导入或粘贴 Markdown / TXT 三级大纲，自动映射章节、目录、页首句、页尾总结和演讲备注。
- **模块化编辑与对齐**：文字选区格式化、批量表格粘贴、LaTeX 公式、图片/视频、时间轴、网格吸附、参考线平移缩放、多选等距与环形分布。
- **放映与演讲者双窗口**：支持全屏放映、四列总览与演讲者双窗口（观众画面与备注/页码同步）。
- **相对路径素材管理**：通过 `整理素材.cmd` 将网页内新增的内嵌图片自动提取并去重保存到 `assert/`，减小 HTML 体积。
- **双格式导出**：通过本地导出服务生成 16:9 高保真 **PDF** 与保留文本框/图片/表格/公式对象的可编辑 **PPTX**。
- **制作方法与调试参考**：随包附带 `WebSlide_制作方法总结.html` 与 `WebSlide_文本块控件调试.html`，辅助理解排版原则与控件表现。

---

## 早期学校模板下载（历史归档）

早期两套独立学校模板（`web-slide-ustb`、`web-slide-lntu`）保留在 [`v1.0.0`](https://github.com/lbsun1999/web-slide/releases/tag/v1.0.0) Release 与对应目录中，不再新增工作台功能：

| 所需早期模板 | 独立下载（v1.0.0） |
| --- | --- |
| 北京科技大学 | [web-slide-ustb.zip](https://github.com/lbsun1999/web-slide/releases/download/v1.0.0/web-slide-ustb.zip) |
| 辽宁工程技术大学 | [web-slide-lntu.zip](https://github.com/lbsun1999/web-slide/releases/download/v1.0.0/web-slide-lntu.zip) |

<details>
<summary>早期学校模板的快速使用、Skill 安装与 PDF 导出说明</summary>

1. 解压对应学校包后，用 Chrome 或 Edge 打开 `template.html` 即可浏览、编辑文字和“保存HTML”。
2. Windows 可进入学校子目录双击 `安装Skill.cmd`（写入 `CODEX_HOME` 或 `~/.codex/skills/`，分别注册 `$beike-ppt-template` / `$lntu-ppt-template`）。
3. 导出 16:9 PDF 需 Python 3.10+ 与本地 Chrome / Edge，双击 `导出PDF.cmd` 或运行 `python scripts/export-pdf.py`。

</details>

---

## 版权与使用边界

- 本项目中的模板、版式和脚本用于科研组会、学术汇报与答辩展示。制作正式报告时，请务必将示例文字、简历、参考文献和占位图片替换为真实材料。
- 各学校模板中的校徽、校名与校园图片权益属于各自权利人；公开可见不代表第三方素材获得重新授权。
- 合作、模板定制或问题反馈联系：[byliao@xs.ustb.edu.cn](mailto:byliao@xs.ustb.edu.cn)。
