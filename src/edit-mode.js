// 编辑模式状态管理（sessionStorage：同一标签页内跨页面保持）
const EDIT_MODE_KEY = 'ninghun:edit-mode'

export function isEditMode() {
  try {
    return sessionStorage.getItem(EDIT_MODE_KEY) === '1'
  } catch {
    return false
  }
}

export function setEditMode(on) {
  try {
    if (on) sessionStorage.setItem(EDIT_MODE_KEY, '1')
    else sessionStorage.removeItem(EDIT_MODE_KEY)
  } catch {
    // 存储不可用时忽略
  }
}

let badge = null

// 编辑模式下在右下角显示一个可点击退出的提示条
export function mountEditBadge(onExit) {
  if (!isEditMode() || badge) return
  badge = document.createElement('button')
  badge.type = 'button'
  badge.className = 'edit-badge'
  badge.textContent = '编辑模式 · 退出'
  badge.title = '点击退出编辑模式'
  badge.addEventListener('click', () => {
    setEditMode(false)
    if (typeof onExit === 'function') onExit()
    else location.reload()
  })
  document.body.append(badge)
}
