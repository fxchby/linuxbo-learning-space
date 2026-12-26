# Linuxbo学习空间

> 记录 **编程、AI、网络、LaTeX** 学习成果的个人知识库，专为本地 **飞牛 NAS（fnOS）** 自托管与 AI 协作持续更新设计。

## 特性

- **四大学习专区**：编程、AI、网络、LaTeX
- **100% 本地化离线可用**：KaTeX 数学公式字体与样式随站打包，无外部 CDN 依赖
- **现代阅读体验**：亮色/暗黑模式自动切换、代码高亮与一键复制、文章目录（TOC）滚动联动、全站即时搜索（`Ctrl+K`）
- **飞牛 NAS 自动同步**：每 2 分钟自动从 GitHub 拉取最新构建产物，推送即更新

## 目录结构

```text
├── content/posts/          # Markdown 原始学习笔记
├── scripts/build.mjs       # 静态站点构建脚本
├── src/assets/             # 样式、脚本与图标
├── dist/                   # 生成的纯静态网页（飞牛 NAS 直接托管此目录）
└── deploy/fnos/            # 飞牛 NAS Docker Compose 一键部署配置
```

## 飞牛 NAS 快速部署

1. 打开飞牛 NAS 网页管理端 → **Docker** → **Compose** → **新增项目**。
2. 项目名称填 `linuxbo-learning-space`，路径任选一个空文件夹。
3. 选择「创建 docker-compose.yml」，粘贴 [`deploy/fnos/docker-compose.yml`](deploy/fnos/docker-compose.yml) 内容并启动。
4. 等待约 10~20 秒首次同步完成后，浏览器访问 `http://你的飞牛NAS_IP:8088` 即可！
