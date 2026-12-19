// 全站文本内容的保存与编辑（只在编辑模式下开放编辑）
const TEXT_KEY = 'ninghun:texts:v2'
const LEGACY_KEY = 'ninghun:part-texts:v1'

let cache = null

function load() {
  if (cache) return cache
  cache = {}
  try {
    // 迁移旧版 part 文本（part-N:title / desc / bar）
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || '{}')
    if (legacy && typeof legacy === 'object') Object.assign(cache, legacy)
    const current = JSON.parse(localStorage.getItem(TEXT_KEY) || '{}')
    if (current && typeof current === 'object') Object.assign(cache, current)
    // 空文本视为未设置：回退到页面默认文字，避免元素被清空后高度为 0 无法点击编辑
    Object.keys(cache).forEach((key) => {
      if (typeof cache[key] !== 'string' || cache[key].trim() === '') delete cache[key]
    })
  } catch {
    cache = {}
  }
  return cache
}

function persist() {
  try {
    localStorage.setItem(TEXT_KEY, JSON.stringify(cache))
  } catch {
    // 隐私模式或存储不可用时忽略
  }
}

// 应用已保存的文本到页面上带 data-edit-key 的元素
export function applySavedTexts() {
  const data = load()
  document.querySelectorAll('[data-edit-key]').forEach((el) => {
    const key = el.dataset.editKey
    if (typeof data[key] === 'string') {
      el.textContent = data[key].replace(/\n{2,}/g, '\n')
    }
  })
}

// 开启文本在线编辑（实时保存到本地）
export function enableTextEditing() {
  const data = load()
  document.querySelectorAll('[data-edit-key]').forEach((el) => {
    if (el.getAttribute('contenteditable') === 'true') return
    const key = el.dataset.editKey

    if (typeof data[key] === 'string') {
      el.textContent = data[key].replace(/\n{2,}/g, '\n')
    }

    el.setAttribute('contenteditable', 'true')
    el.setAttribute('spellcheck', 'false')
    el.setAttribute('title', '点击编辑，内容会自动保存')
    el.dataset.placeholder = '点击输入文字…'

    // 输入时实时保存（多余空行规整为单行换行；清空则回退默认文字）
    el.addEventListener('input', () => {
      const value = el.innerText.replace(/\n{2,}/g, '\n').replace(/\n+$/, '')
      if (value.trim() === '') delete data[key]
      else data[key] = value
      persist()
    })

    // 粘贴只保留纯文本
    el.addEventListener('paste', (e) => {
      e.preventDefault()
      const text = (e.clipboardData || window.clipboardData).getData('text/plain')
      document.execCommand('insertText', false, text)
    })

    // 多行文本框以外的元素：回车结束编辑
    const multiline = el.classList.contains('part-desc') || el.classList.contains('part-bar-text')
    if (!multiline) {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          el.blur()
        }
      })
    }
  })
}
