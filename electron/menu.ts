import { Menu, app, BrowserWindow, MenuItemConstructorOptions } from 'electron'

export function createMenu(): void {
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
      label: '文件',
      submenu: [
        {
          label: '新建',
          accelerator: 'CmdOrCtrl+N',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:new-file')
        },
        {
          label: '打开...',
          accelerator: 'CmdOrCtrl+O',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:open-file')
        },
        { type: 'separator' },
        {
          label: '保存',
          accelerator: 'CmdOrCtrl+S',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:save')
        },
        {
          label: '另存为...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:save-as')
        },
        { type: 'separator' },
        {
          label: '导出 HTML...',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:export-html')
        },
        {
          label: '导出 PDF...',
          accelerator: 'CmdOrCtrl+P',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:export-pdf')
        },
        {
          label: '导出 Word...',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:export-docx')
        }
      ]
    },

    {
      label: '编辑',
      submenu: [
        {
          label: '加粗',
          accelerator: 'CmdOrCtrl+B',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-bold')
        },
        {
          label: '斜体',
          accelerator: 'CmdOrCtrl+I',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-italic')
        },
        { type: 'separator' },
        {
          label: '插入代码',
          accelerator: 'CmdOrCtrl+Shift+C',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:insert-code')
        },
        {
          label: '插入链接',
          accelerator: 'CmdOrCtrl+K',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:insert-link')
        },
        {
          label: '插入图片',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:insert-image')
        },
        { type: 'separator' },
        { role: 'undo' },
        { role: 'redo' }
      ]
    },

    {
      label: '视图',
      submenu: [
        {
          label: '切换预览',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => BrowserWindow.getFocusedWindow()?.webContents.send('menu:toggle-preview')
        },
        {
          label: '切换侧边栏',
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
      label: '帮助',
      submenu: [
        {
          label: '关于 MDE',
          click: () => {
            const { dialog } = require('electron')
            dialog.showMessageBox({
              type: 'info',
              title: '关于 MDE',
              message: 'MDE - Markdown Editor',
              detail: '版本 1.0.0\n全功能桌面端 Markdown 编辑器\n基于 Electron + CodeMirror 6 + unified 技术栈'
            })
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}
