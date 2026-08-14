# CityU MSAIB 选课板

CityU MSc Artificial Intelligence in Business 2026/27 Semester A、B 的静态课程资料与可视化排课工具。

## 本地运行

```bash
pnpm install
pnpm dev
```

更新课程数据时必须使用完整的数据构建入口，避免只生成 Semester A：

```bash
pnpm data:build
```

只检查现有数据而不重建时运行：

```bash
pnpm data:validate
```

生产构建使用 Vinext，产物位于 `dist/`，可直接用于 Sites 部署。

项目同时包含 GitHub Pages 工作流。公开仓库命名为
`cityu-msaib-course-board` 并推送到 `main` 后，工作流会自动构建并发布。

## 数据口径

- 时间、CRN、Section、教师和教室来自 CityU Master Class Schedule。
- 培养方案结构按 DegreeWorks 整理。
- 公开课程经验与官方信息分区呈现，并保留原始链接及年份。
- 本站不是 CityU 官方网站，最终以 AIMS、Canvas 和 Programme Office 为准。
