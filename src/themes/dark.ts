import { darkThemeVars } from './base'

/**
 * 暗色主题
 * 应用 CSS 变量到 document.documentElement
 */
export function applyDarkTheme(): void {
  const root = document.documentElement
  for (const key of Object.keys(darkThemeVars)) {
    root.style.setProperty(key, darkThemeVars[key as keyof typeof darkThemeVars])
  }
}
