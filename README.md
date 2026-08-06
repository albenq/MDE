# MDE Markdown Editor

> 全功能桌面端 Markdown 编辑器，基于 Electron + React + CodeMirror 构建。
> A full-featured desktop Markdown editor built with Electron + React + CodeMirror.
> Electron + React + CodeMirror で構築された、フル機能のデスクトップ Markdown エディター。

## 特性 / Features / 特徴

- ✨ **实时渲染编辑** — 基于 CodeMirror 6 的 Markdown 编辑体验
- ✨ **Live Preview Editing** — Markdown editing experience built on CodeMirror 6
- ✨ **リアルタイムレンダリング編集** — CodeMirror 6 ベースの Markdown 編集体験

- 📝 **GFM 支持** — 任务列表、表格、删除线等 GitHub 风格 Markdown
- 📝 **GFM Support** — GitHub-flavored Markdown: task lists, tables, strikethrough, and more
- 📝 **GFM サポート** — タスクリスト、テーブル、取り消し線などの GitHub スタイル Markdown

- 🔢 **数学公式** — KaTeX 数学公式渲染（行内和块级）
- 🔢 **Math Formulas** — KaTeX math rendering (inline and block)
- 🔢 **数式** — KaTeX による数式レンダリング（インライン・ブロック）

- 🎨 **语法高亮** — 丰富的 Markdown 语法高亮主题
- 🎨 **Syntax Highlighting** — rich Markdown syntax highlighting themes
- 🎨 **シンタックスハイライト** — 豊富な Markdown 構文ハイライトテーマ

- 🖼️ **HTML 原始内容** — 支持嵌入 HTML
- 🖼️ **Raw HTML** — supports embedding HTML
- 🖼️ **生の HTML** — HTML の埋め込みをサポート

- 🔗 **自动锚点** — 标题自动生成锚点链接
- 🔗 **Automatic Anchors** — headings automatically generate anchor links
- 🔗 **自動アンカー** — 見出しに自動でアンカーリンクを生成

- 📂 **文件管理** — 内置文件树，轻松管理文档
- 📂 **File Management** — built-in file tree for easy document management
- 📂 **ファイル管理** — 内蔵ファイルツリーでドキュメントを簡単に管理

- 🌙 **主题切换** — 亮色/暗色主题
- 🌙 **Theme Switching** — light/dark themes
- 🌙 **テーマ切り替え** — ライト／ダークテーマ

- 🌐 **多语言界面** — 支持中文 / English / 日本語，界面、菜单、工具栏提示等一键切换，偏好自动保存
- 🌐 **Multi-language UI** — switch between 中文 / English / 日本語 for interface, menus, toolbar tooltips, etc.; preferences are saved automatically
- 🌐 **多言語 UI** — 中文／English／日本語 を画面・メニュー・ツールバーのヒントなどでワンクリック切替。設定は自動保存

- ⚡ **高性能** — 基于 Vite 构建，快速启动
- ⚡ **High Performance** — built with Vite for fast startup
- ⚡ **高性能** — Vite ベースの高速起動

## 技术栈 / Tech Stack / 技術スタック

- **框架**：Electron 33 + React 18
- **Framework**: Electron 33 + React 18
- **フレームワーク**: Electron 33 + React 18

- **构建**：electron-vite + Vite 6
- **Build**: electron-vite + Vite 6
- **ビルド**: electron-vite + Vite 6

- **编辑器**：CodeMirror 6
- **Editor**: CodeMirror 6
- **エディター**: CodeMirror 6

- **样式**：CSS Variables + 主题系统
- **Styling**: CSS Variables + theme system
- **スタイル**: CSS Variables + テーマシステム

- **Markdown 处理**：remark + rehype 生态
- **Markdown Processing**: remark + rehype ecosystem
- **Markdown 処理**: remark + rehype エコシステム

- **数学**：KaTeX
- **Math**: KaTeX
- **数式**: KaTeX

- **状态管理**：Zustand
- **State Management**: Zustand
- **状態管理**: Zustand

- **开发语言**：TypeScript
- **Language**: TypeScript
- **言語**: TypeScript

- **打包**：electron-builder
- **Packaging**: electron-builder
- **パッケージング**: electron-builder

## 开始使用 / Getting Started / はじめに

### 前置要求 / Prerequisites / 前提条件

- Node.js >= 18
- npm >= 9

### 安装 / Installation / インストール

```bash
git clone <repo-url>
cd mde
npm install
```

### 开发 / Development / 開発

```bash
npm run dev
```

### 类型检查 / Type Checking / 型チェック

```bash
npm run typecheck
```

### 构建 / Build / ビルド

```bash
npm run build
```

### 打包（Windows）/ Packaging (Windows) / パッケージング（Windows）

```bash
npm run pack:win
npm run pack:win-portable   # 便携版 / Portable version / ポータブル版
```

## 项目结构 / Project Structure / プロジェクト構成

```
mde/
├── electron/          # Electron 主进程 / main process / メインプロセス
│   ├── main.ts        # 主进程入口 / entry point / エントリーポイント
│   ├── preload.ts     # 预加载脚本 / preload script / プリロードスクリプト
│   └── menu.ts        # 应用菜单 / app menu / アプリケーションメニュー
├── src/               # 渲染进程 / renderer process / レンダラープロセス
│   ├── components/    # React 组件 / React components / React コンポーネント
│   ├── store/         # Zustand 状态管理 / state management / 状態管理
│   ├── services/      # IPC 服务层 / IPC service layer / IPC サービス層
│   ├── theme/         # 主题系统 / theme system / テーマシステム
│   └── styles/        # 全局样式 / global styles / グローバルスタイル
├── shared/            # 共享常量 / shared constants / 共有定数
│   └── ipc-channels.ts # IPC 通道定义 / IPC channel definitions / IPC チャンネル定義
├── public/            # 静态资源 / static assets / 静的リソース
├── scripts/           # 辅助脚本 / helper scripts / 補助スクリプト
└── package.json
```

## 更新日志 / Changelog / 更新履歴

### v1.1.0 (2026-08-06)

- 🌐 **多语言界面** — 新增中文 / English / 日本語 三种界面语言，覆盖应用内菜单、工具栏提示、状态栏、预览、对话框及原生菜单等全部 UI 文案
- 🌐 **Multi-language UI** — Added Chinese / English / Japanese interface languages, covering all UI copy: in-app menus, toolbar tooltips, status bar, preview, dialogs, and native menus
- 🌐 **多言語 UI** — 中文／English／日本語 の 3 言語に対応。アプリ内メニュー、ツールバーのヒント、ステータスバー、プレビュー、ダイアログ、ネイティブメニューなどすべての UI 文言をカバー

- 🗂️ **语言切换菜单** — 应用内菜单与原生菜单均新增语言切换入口，当前语言带勾选标记，切换即时生效
- 🗂️ **Language Switch Menu** — Both in-app and native menus have a language switcher; the current language is checked and changes take effect instantly
- 🗂️ **言語切替メニュー** — アプリ内メニューとネイティブメニューの両方に言語切替を追加。現在の言語にチェックマークが付き、切り替えは即時反映

- 💾 **偏好持久化** — 语言选择自动保存至配置文件，重启后自动恢复
- 💾 **Preference Persistence** — Language selection is saved to the config file and restored automatically after restart
- 💾 **設定の永続化** — 言語設定は設定ファイルに自動保存され、再起動後に自動復元

- 🔢 **关于对话框版本号动态化** — 原生菜单"关于"对话框版本号改为读取应用实际版本，避免硬编码漂移
- 🔢 **Dynamic Version in About Dialog** — The About dialog version now reads the actual app version instead of a hardcoded string, preventing version drift
- 🔢 **バージョン表示の動的化** — ネイティブメニューの「バージョン情報」ダイアログで実際のアプリバージョンを参照するよう変更（ハードコードによる乖離を防止）

## 许可 / License / ライセンス

- 中文：MIT — 本项目基于 MIT 许可证发布。
- English: MIT — This project is released under the MIT License.
- 日本語：MIT — 本プロジェクトは MIT ライセンスの下で公開されています。
