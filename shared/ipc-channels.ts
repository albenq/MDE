/**
 * IPC 通道名称常量
 * 主进程与渲染进程之间的通信通道定义
 */
export const IPC_CHANNELS = {
  // 文件操作
  FILE_OPEN: 'file:open',
  FILE_OPEN_PATH: 'file:open-path',
  FILE_GET_PENDING_PATH: 'file:get-pending-path',
  FILE_SAVE: 'file:save',
  FILE_SAVE_AS: 'file:save-as',
  FILE_GET_CONTENT: 'file:get-content',
  FILE_SET_CONTENT: 'file:set-content',
  FILE_GET_PATH: 'file:get-path',
  FILE_SAVE_IMAGE: 'file:save-image',

  // 窗口操作
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_IS_MAXIMIZED: 'window:is-maximized',

  // 导出
  EXPORT_HTML: 'export:html',
  EXPORT_PDF: 'export:pdf',
  EXPORT_DOCX: 'export:docx',
  EXPORT_MARKDOWN: 'export:markdown',

  // 菜单事件
  MENU_NEW_FILE: 'menu:new-file',
  MENU_OPEN_FILE: 'menu:open-file',
  MENU_SAVE: 'menu:save',
  MENU_SAVE_AS: 'menu:save-as',
  MENU_EXPORT_HTML: 'menu:export-html',
  MENU_EXPORT_PDF: 'menu:export-pdf',
  MENU_TOGGLE_BOLD: 'menu:toggle-bold',
  MENU_TOGGLE_ITALIC: 'menu:toggle-italic',
  MENU_INSERT_CODE: 'menu:insert-code',
  MENU_INSERT_LINK: 'menu:insert-link',
  MENU_INSERT_IMAGE: 'menu:insert-image',
  MENU_TOGGLE_PREVIEW: 'menu:toggle-preview',
  MENU_TOGGLE_SIDEBAR: 'menu:toggle-sidebar',

  // 主题
  THEME_GET: 'theme:get',
  THEME_SET: 'theme:set',

  // 对话框
  DIALOG_OPEN_FILE: 'dialog:open-file',
  DIALOG_SAVE_FILE: 'dialog:save-file',

  // 自动保存
  AUTOSAVE_SET: 'autosave:set',
  AUTOSAVE_GET: 'autosave:get',

  // 配置持久化
  CONFIG_LOAD: 'config:load',
  CONFIG_SAVE: 'config:save',

  // 应用信息
  APP_GET_VERSION: 'app:get-version',
  APP_OPEN_EXTERNAL: 'app:open-external',
  APP_CHECK_UPDATE: 'app:check-update',
  APP_SET_LANGUAGE: 'app:set-language'
} as const
