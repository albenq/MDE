// IPC 模块聚合入口
// 各子模块在各自的文件中通过 ipcMain.handle 注册
// 在 main.ts 中依次调用注册函数
export {}

// 确保各模块被加载
import './file'
import './window'
import './export'
import './app'

console.log('[MDE] IPC modules loaded')
