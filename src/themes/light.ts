import { lightThemeVars } from './base'

/**
 * 亮色主题
 * 应用 CSS 变量到 document.documentElement
 */
export function applyLightTheme(): void {
  const root = document.documentElement
  for (const key of Object.keys(lightThemeVars)) {
    root.style.setProperty(key, lightThemeVars[key as keyof typeof lightThemeVars])
  }
}
