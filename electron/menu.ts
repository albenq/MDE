import { Menu, app, BrowserWindow, MenuItemConstructorOptions } from 'electron'
import { mt, getMainLanguage, LANGUAGES } from './i18n'

/**
 * 通知渲染进程切换语言（渲染进程持有语言状态与持久化，
 * 变更后通过 app:set-language 回传主进程重建菜单）
 */
function sendSetLanguage(lang: string): void {
  BrowserWindow.getFocusedWindow()?.webContents.send('menu:set-language', lang)
}

export function applyMenu(): void {
  const isMac = process.platform === 'darwin'

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const }
            ]
          } as MenuItemConstructorOptions
        ]
      : []),

    {
      label: mt('native.file'),
      submenu: [
        {
          label: mt('native.newFile'),
          accelerator: 'CmdOrCtrl+N',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:new-file')
        },
        {
          label: mt('native.open'),
          accelerator: 'CmdOrCtrl+O',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:open-file')
        },
        { type: 'separator' },
        {
          label: mt('native.save'),
          accelerator: 'CmdOrCtrl+S',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:save')
        },
        {
          label: mt('native.saveAs'),
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:save-as')
        },
        { type: 'separator' },
        {
          label: mt('native.exportHtml'),
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:export-html')
        },
        {
          label: mt('native.exportPdf'),
          accelerator: 'CmdOrCtrl+P',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:export-pdf')
        },
        {
          label: mt('native.exportWord'),
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:export-docx')
        }
      ]
    },

    {
      label: mt('native.edit'),
      submenu: [
        {
          label: mt('native.bold'),
          accelerator: 'CmdOrCtrl+B',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-bold')
        },
        {
          label: mt('native.italic'),
          accelerator: 'CmdOrCtrl+I',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-italic')
        },
        { type: 'separator' },
        {
          label: mt('native.insertCode'),
          accelerator: 'CmdOrCtrl+Shift+C',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:insert-code')
        },
        {
          label: mt('native.insertLink'),
          accelerator: 'CmdOrCtrl+K',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:insert-link')
        },
        {
          label: mt('native.insertImage'),
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:insert-image')
        },
        { type: 'separator' },
        { role: 'undo' },
        { role: 'redo' }
      ]
    },

    {
      label: mt('native.view'),
      submenu: [
        {
          label: mt('native.togglePreview'),
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-preview')
        },
        {
          label: mt('native.toggleSidebar'),
          accelerator: 'CmdOrCtrl+Shift+B',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-sidebar')
        },
        { type: 'separator' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' }
      ]
    },

    {
      label: mt('native.language'),
      submenu: LANGUAGES.map(({ value, native }) => ({
        label: native,
        type: 'radio' as const,
        checked: getMainLanguage() === value,
        click: () => sendSetLanguage(value)
      }))
    },

    {
      label: mt('native.help'),
      submenu: [
        {
          label: mt('native.about'),
          click: () => {
            const { dialog } = require('electron')
            dialog.showMessageBox({
              type: 'info',
              title: mt('native.aboutTitle'),
              message: 'MDE - Markdown Editor',
              detail: mt('native.aboutDetail', { version: app.getVersion() })
            })
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

/** 兼容旧入口（createMenu 即 applyMenu） */
export function createMenu(): void {
  applyMenu()
}
