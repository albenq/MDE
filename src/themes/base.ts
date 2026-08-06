/**
 * 基础主题 Token 定义
 * 所有颜色通过 CSS 变量控制，支持亮/暗主题切换
 */
export const baseTheme = {
  // 字体
  fontMono: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Noto Sans SC', monospace",
  fontSans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  fontSize: '16px',
  lineHeight: 1.7,

  // 间距
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    xxl: '32px'
  },

  // 圆角
  radius: {
    sm: '4px',
    md: '6px',
    lg: '8px',
    xl: '12px'
  },

  // 阴影
  shadow: {
    sm: '0 1px 3px rgba(0,0,0,0.08)',
    md: '0 4px 12px rgba(0,0,0,0.1)',
    lg: '0 8px 24px rgba(0,0,0,0.12)'
  },

  // 过渡
  transition: '0.2s ease'
}

export const lightThemeVars = {
  '--font-mono': "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Noto Sans SC', monospace",
  '--font-sans': "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  '--bg-primary': '#ffffff',
  '--bg-secondary': '#f8f9fa',
  '--bg-tertiary': '#f0f1f3',
  '--bg-hover': '#e9ecef',
  '--bg-active': '#dee2e6',

  '--text-primary': '#1a1a2e',
  '--text-secondary': '#495057',
  '--text-tertiary': '#868e96',
  '--text-placeholder': '#adb5bd',
  '--text-inverse': '#ffffff',

  '--border-primary': '#dee2e6',
  '--border-secondary': '#e9ecef',
  '--border-active': '#4a90d9',

  '--accent-primary': '#4a90d9',
  '--accent-secondary': '#5ba0e8',
  '--accent-hover': '#3a7bc8',
  '--accent-active': '#2a6bb8',
  '--accent-bg': '#e8f0fe',

  '--status-ok': '#2ecc71',
  '--status-warn': '#f39c12',
  '--status-error': '#e74c3c',
  '--status-info': '#3498db',

  '--titlebar-bg': '#f0f1f3',
  '--titlebar-text': '#495057',
  '--toolbar-bg': '#f8f9fa',
  '--sidebar-bg': '#f8f9fa',
  '--statusbar-bg': '#f0f1f3',

  '--editor-bg': '#ffffff',
  '--editor-text': '#1a1a2e',
  '--editor-cursor': '#1a1a2e',
  // 反色选中（亮色主题）：背景 = 深蓝，文字 = 白
  '--editor-selection-bg': '#868e96',
  '--editor-selection-text': '#ffffff',
  '--editor-gutter': '#f0f1f3',
  '--editor-gutter-text': '#868e96',
  '--editor-line-active': '#f8f9fa',

  '--heading-1': '#1a1a2e',
  '--heading-2': '#2d3361',
  '--heading-3': '#4a90d9',
  '--heading-4': '#5ba0e8',
  '--heading-5': '#6c757d',
  '--heading-6': '#adb5bd',

  '--preview-bg': '#ffffff',
  '--preview-text': '#1a1a2e',
  '--preview-code-bg': '#f5f5f5',
  '--preview-code-text': '#1a1a2e',
  '--preview-blockquote-bg': '#f8f9fa',
  '--preview-blockquote-border': '#4a90d9',
  '--preview-table-border': '#dee2e6',
  '--preview-table-header': '#f5f5f5',
  '--preview-hr': '#e9ecef',
  '--preview-link': '#4a90d9',
  '--preview-link-hover': '#2a6bb8',

  '--scrollbar-thumb': '#ced4da',
  '--scrollbar-track': 'transparent',
  '--scrollbar-thumb-hover': '#adb5bd',

  '--shadow-sm': '0 1px 3px rgba(0,0,0,0.08)',
  '--shadow-md': '0 4px 12px rgba(0,0,0,0.1)',
  '--shadow-lg': '0 8px 24px rgba(0,0,0,0.12)'
}

export const darkThemeVars: Record<string, string> = {
  '--font-mono': "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Noto Sans SC', monospace",
  '--font-sans': "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  '--bg-primary': '#1a1b26',
  '--bg-secondary': '#1f2133',
  '--bg-tertiary': '#252738',
  '--bg-hover': '#2a2c3e',
  '--bg-active': '#32344a',

  '--text-primary': '#c9d1d9',
  '--text-secondary': '#8b949e',
  '--text-tertiary': '#6e7681',
  '--text-placeholder': '#484f58',
  '--text-inverse': '#1a1a2e',

  '--border-primary': '#30363d',
  '--border-secondary': '#21262d',
  '--border-active': '#58a6ff',

  '--accent-primary': '#58a6ff',
  '--accent-secondary': '#79b8ff',
  '--accent-hover': '#3a8bdb',
  '--accent-active': '#1f6feb',
  '--accent-bg': '#0d1117',

  '--status-ok': '#3fb950',
  '--status-warn': '#d29922',
  '--status-error': '#f85149',
  '--status-info': '#58a6ff',

  '--titlebar-bg': '#161b22',
  '--titlebar-text': '#8b949e',
  '--toolbar-bg': '#1f2133',
  '--sidebar-bg': '#1f2133',
  '--statusbar-bg': '#161b22',

  '--editor-bg': '#1a1b26',
  '--editor-text': '#c9d1d9',
  '--editor-cursor': '#c9d1d9',
  // 反色选中（暗色主题）：背景 = 白，文字 = 深蓝
  '--editor-selection-bg': '#ffffff',
  '--editor-selection-text': '#1e3a8a',
  '--editor-gutter': '#161b22',
  '--editor-gutter-text': '#484f58',
  '--editor-line-active': '#1f2133',

  '--heading-1': '#e6edf3',
  '--heading-2': '#58a6ff',
  '--heading-3': '#79b8ff',
  '--heading-4': '#8b949e',
  '--heading-5': '#6e7681',
  '--heading-6': '#484f58',

  '--preview-bg': '#1a1b26',
  '--preview-text': '#c9d1d9',
  '--preview-code-bg': '#161b22',
  '--preview-code-text': '#c9d1d9',
  '--preview-blockquote-bg': '#1f2133',
  '--preview-blockquote-border': '#58a6ff',
  '--preview-table-border': '#30363d',
  '--preview-table-header': '#1f2133',
  '--preview-hr': '#30363d',
  '--preview-link': '#58a6ff',
  '--preview-link-hover': '#79b8ff',

  '--scrollbar-thumb': '#30363d',
  '--scrollbar-track': 'transparent',
  '--scrollbar-thumb-hover': '#484f58',

  '--shadow-sm': '0 1px 3px rgba(0,0,0,0.3)',
  '--shadow-md': '0 4px 12px rgba(0,0,0,0.4)',
  '--shadow-lg': '0 8px 24px rgba(0,0,0,0.5)'
}
