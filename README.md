# MDE Markdown Editor

全功能桌面端 Markdown 编辑器，基于 Electron + React + CodeMirror 构建。

## 特性

- ✨ **实时渲染编辑** — 基于 CodeMirror 6 的 Markdown 编辑体验
- 📝 **GFM 支持** — 任务列表、表格、删除线等 GitHub 风格 Markdown
- 🔢 **数学公式** — KaTeX 数学公式渲染（行内和块级）
- 🎨 **语法高亮** — 丰富的 Markdown 语法高亮主题
- 🖼️ **HTML 原始内容** — 支持嵌入 HTML
- 🔗 **自动锚点** — 标题自动生成锚点链接
- 📂 **文件管理** — 内置文件树，轻松管理文档
- 🌙 **主题切换** — 亮色/暗色主题
- ⚡ **高性能** — 基于 Vite 构建，快速启动

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron 33 + React 18 |
| 构建 | electron-vite + Vite 6 |
| 编辑器 | CodeMirror 6 |
| 样式 | CSS Variables + 主题系统 |
| Markdown | remark + rehype 生态 |
| 数学 | KaTeX |
| 状态管理 | Zustand |
| 语言 | TypeScript |
| 打包 | electron-builder |

## 开始使用

### 前置要求

- Node.js >= 18
- npm >= 9

### 安装

```bash
git clone <repo-url>
cd mde
npm install
```

### 开发

```bash
npm run dev
```

### 类型检查

```bash
npm run typecheck
```

### 构建

```bash
npm run build
```

### 打包（Windows）

```bash
npm run pack:win
npm run pack:win-portable   # 便携版
```

## 项目结构

```
mde/
├── electron/          # Electron 主进程
│   ├── main.ts        # 主进程入口
│   ├── preload.ts     # 预加载脚本
│   └── menu.ts        # 应用菜单
├── src/               # 渲染进程
│   ├── components/    # React 组件
│   ├── store/         # Zustand 状态管理
│   ├── service/       # IPC 服务层
│   ├── theme/         # 主题系统
│   └── styles/        # 全局样式
├── shared/            # 共享常量
│   └── ipc-channels.ts # IPC 通道定义
├── public/            # 静态资源
├── scripts/           # 辅助脚本
└── package.json
```

## 许可

MIT
