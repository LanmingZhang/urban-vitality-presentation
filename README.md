# 何以聚人，何以留人？
城市分析技术 · 上海商业综合体双尺度空间活力研究（24 页合并交互汇报）。

## 开发预览
依赖：Python 3 与 Node.js。无需额外 Python/Node 依赖。
1. 克隆仓库并进入目录。
2. 运行 `python src/build.py`（Windows 也可使用 `py src/build.py`）。
3. 直接打开 `dist/index.html`，或执行 `python -m http.server 8000 --directory dist` 并访问 http://localhost:8000/ 。

## 源码结构
- `src/shell.html`：共用样式、前置叙事 01–10 页、研究页模板。
- `src/app.js`：研究页 12–22 的交互以及共同导航。
- `src/product/`：第 23 页产品原理框架 V2、第 24 页莘庄维璟印象城案例；两页在构建时嵌入。
- `assets/photos/`：20 张图片。
- `assets/deck-data.json.gz`：原汇报内嵌数据与 28 幅研究图件。
- `src/build.py`：自动生成完全离线的 HTML（`dist/index.html`）；`python src/build.py --online` 生成按需加载版（须通过 HTTP 访问）。

## 小组协作
请创建自己的分支（例如 `intro-edit`、`maps-edit`、`ml-edit`），先构建预览，再通过 Pull Request 合并。编辑同一个源码文件时应限制修改范围并及时同步。不要提交重复生成的大型 HTML 或未授权的额外原始数据。合并到 main 之后 GitHub Actions 会重新部署 Pages，采用独立照片、科研图和按需加载的建筑轮廓，避免整个离线 HTML 一次下载。
