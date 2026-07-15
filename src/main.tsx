import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { applyLightTheme } from './themes/light'
import './styles/index.css'

// 隐藏启动加载画面
function hideStartupLoading(): void {
  const el = document.getElementById('startup-loading')
  if (el) el.classList.add('hidden')
}

// 全局错误捕获 - 帮助诊断启动卡死问题
window.onerror = (msg, url, line, col, err) => {
  const detail = `[ERROR] ${msg}\n  at ${url}:${line}:${col}\n${err?.stack || ''}`
  console.error(detail)
  hideStartupLoading()
  document.title = 'MDE - ERROR'
  const root = document.getElementById('root')
  if (root) root.innerHTML = `<pre style="color:red;white-space:pre-wrap;padding:20px;font:14px monospace">${detail}</pre>`
}
window.addEventListener('unhandledrejection', (e) => {
  const detail = `[UNHANDLED REJECTION] ${e.reason}\n${e.reason?.stack || ''}`
  console.error(detail)
  hideStartupLoading()
  document.title = 'MDE - ERROR'
  const root = document.getElementById('root')
  if (root) root.innerHTML = `<pre style="color:red;white-space:pre-wrap;padding:20px;font:14px monospace">${detail}</pre>`
})

// 应用默认亮色主题
applyLightTheme()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App onMounted={hideStartupLoading} />
  </React.StrictMode>
)
