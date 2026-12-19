import './page.css'
import './edit.css'
import './mingyan.css'
import { applySavedTexts, enableTextEditing } from './edit-texts.js'
import { isEditMode, mountEditBadge } from './edit-mode.js'
import { defaultNotes } from './mingyan-data.js'

// 名言墙：便利贴保存在本地；文本导入与移除仅在编辑模式下开放
const STORAGE_KEY = 'ninghun:mingyan:notes:v1'

const board = document.getElementById('board')
const boardEmpty = document.getElementById('boardEmpty')
const form = document.getElementById('quoteForm')
const quoteInput = document.getElementById('quoteInput')
const authorInput = document.getElementById('quoteAuthor')

const editing = isEditMode()

let notes = []
try {
  const stored = localStorage.getItem(STORAGE_KEY)
  // 首次访问且本地无记录：使用内置默认便利贴
  notes = stored !== null ? JSON.parse(stored) || [] : defaultNotes.map((n) => ({ ...n }))
} catch {
  notes = defaultNotes.map((n) => ({ ...n }))
}

let topZ = Math.max(1, ...notes.map((n) => (typeof n.z === 'number' ? n.z + 1 : 1)))
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

// 编辑模式：便利贴可拖动移动、右下角手柄缩放（实时保存）
function attachNoteInteractions(el, note) {
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.sticky-remove, .sticky-resize')) return
    e.preventDefault()
    const startX = e.clientX
    const startY = e.clientY
    const rect = board.getBoundingClientRect()
    const startLeft = (note.x / 100) * rect.width
    const startTop = (note.y / 100) * rect.height

    note.z = topZ++
    el.style.zIndex = String(note.z)
    el.classList.add('is-dragging')

    const onMove = (ev) => {
      const nx = startLeft + (ev.clientX - startX)
      const ny = startTop + (ev.clientY - startY)
      note.x = +clamp((nx / rect.width) * 100, -2, 94).toFixed(2)
      note.y = +clamp((ny / rect.height) * 100, -2, 94).toFixed(2)
      el.style.left = `${note.x}%`
      el.style.top = `${note.y}%`
    }
    const onUp = () => {
      el.classList.remove('is-dragging')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      persist() // 实时保存
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  })

  const handle = el.querySelector('.sticky-resize')
  if (handle) {
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      e.stopPropagation()
      const startX = e.clientX
      const startW = el.offsetWidth
      const maxW = Math.max(220, board.clientWidth * 0.8)
      try {
        handle.setPointerCapture?.(e.pointerId)
      } catch {
        // 指针不可捕获时忽略
      }

      const onMove = (ev) => {
        const w = clamp(startW + (ev.clientX - startX), 140, maxW)
        note.w = Math.round(w)
        el.style.width = `${note.w}px`
      }
      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        persist() // 实时保存
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    })
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
  } catch {
    // 存储不可用时忽略
  }
}

function createNoteEl(note) {
  const el = document.createElement('article')
  el.className = editing ? 'sticky-note is-editable' : 'sticky-note'
  el.dataset.id = note.id
  el.style.left = `${note.x}%`
  el.style.top = `${note.y}%`
  el.style.zIndex = String(note.z || 1)
  if (typeof note.w === 'number') el.style.width = `${note.w}px`
  el.style.setProperty('--rot', `${note.rot}deg`)

  if (editing) {
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'sticky-remove'
    remove.setAttribute('aria-label', '移除这句名言')
    remove.textContent = '×'
    el.append(remove)
  }

  const text = document.createElement('p')
  text.className = 'sticky-text'
  text.textContent = note.text
  el.append(text)

  if (note.author) {
    const author = document.createElement('p')
    author.className = 'sticky-author'
    author.textContent = `— ${note.author}`
    el.append(author)
  }

  if (editing) {
    const resize = document.createElement('div')
    resize.className = 'sticky-resize'
    resize.title = '拖动缩放'
    el.append(resize)
    attachNoteInteractions(el, note)
  }

  return el
}

function render() {
  board.querySelectorAll('.sticky-note').forEach((el) => el.remove())
  notes.forEach((note) => board.append(createNoteEl(note)))
  boardEmpty.hidden = notes.length > 0
}

// 在墙板空白范围内随机挑一个位置（尽量不与已有便利贴重叠）
function pickPosition() {
  const rect = board.getBoundingClientRect()
  const bw = Math.max(rect.width, 320)
  const bh = Math.max(rect.height, 360)
  const noteW = Math.min(250, Math.max(190, bw * 0.22))
  const noteH = 220
  const marginX = 16
  const marginY = 22

  if (notes.length === 0) {
    return {
      x: randomBetween(6, Math.max(8, 86 - (noteW / bw) * 100)),
      y: randomBetween(6, 40),
    }
  }

  let best = null
  let bestDist = -1
  for (let i = 0; i < 40; i++) {
    const px = randomBetween(marginX, Math.max(marginX + 1, bw - noteW - marginX))
    const py = randomBetween(marginY, Math.max(marginY + 1, bh - noteH - marginY))
    let minDist = Infinity
    for (const n of notes) {
      const nx = (n.x / 100) * bw + noteW / 2
      const ny = (n.y / 100) * bh + noteH / 2
      const dist = Math.hypot(nx - (px + noteW / 2), ny - (py + noteH / 2))
      if (dist < minDist) minDist = dist
    }
    if (minDist > bestDist) {
      bestDist = minDist
      best = { px, py }
    }
  }
  return {
    x: (best.px / bw) * 100,
    y: (best.py / bh) * 100,
  }
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

// 文本：加载已保存内容，编辑模式下可编辑
applySavedTexts()

if (editing) {
  form.hidden = false
  enableTextEditing()
  mountEditBadge()

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const text = quoteInput.value.trim()
    if (!text) return
    const author = authorInput.value.trim()
    const pos = pickPosition()
    const note = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      author,
      x: +pos.x.toFixed(2),
      y: +pos.y.toFixed(2),
      rot: +(Math.random() * 12 - 6).toFixed(1), // -6° ~ 6°
      z: topZ++,
      createdAt: Date.now(),
    }
    notes.push(note)
    persist()
    boardEmpty.hidden = true
    board.append(createNoteEl(note))

    quoteInput.value = ''
    authorInput.value = ''
    quoteInput.focus()
  })

  // 移除便利贴
  board.addEventListener('click', (e) => {
    const btn = e.target.closest('.sticky-remove')
    if (!btn) return
    const noteEl = btn.closest('.sticky-note')
    const id = noteEl.dataset.id
    notes = notes.filter((note) => note.id !== id)
    persist()
    noteEl.remove()
    boardEmpty.hidden = notes.length > 0
  })

  // 输入框内回车直接提交（Shift+Enter 换行）
  quoteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      form.requestSubmit()
    }
  })
} else {
  boardEmpty.textContent = '墙面还空着。'
}

render()
