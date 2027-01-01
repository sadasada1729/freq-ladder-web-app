import { createMetrics } from './metrics.js'

const metrics = createMetrics(window)
const storageKey = 'freq-ladder.analytics.v1'
const panel = document.querySelector('#cookies')
const preferences = document.querySelector('#preferences')
const notice = document.querySelector('#notice')

function readChoice() {
  try {
    const value = localStorage.getItem(storageKey)
    return value === 'allow' || value === 'deny' ? value : null
  } catch {
    return null
  }
}

function showPanel(open) {
  panel.hidden = !open
  preferences.setAttribute('aria-expanded', String(open))
}

function applyChoice(value) {
  metrics.setConsent(value === 'allow')
  document.querySelector('#choice').textContent = !metrics.available
    ? 'この環境ではアクセス解析は無効です。'
    : value ? '現在の設定は「' + (value === 'allow' ? '許可' : '拒否') + '」です。' : ''
  showPanel(!value && metrics.available)
}

function choose(value) {
  let saved = true
  try {
    localStorage.setItem(storageKey, value)
  } catch {
    saved = false
  }
  applyChoice(value)
  preferences.focus({ preventScroll: true })
  notice.textContent = saved
    ? 'Cookie 設定を保存しました。'
    : '設定を保存できないため、このページでのみ選択が有効です。'
}

function openSettings() {
  notice.textContent = ''
  showPanel(true)
  document.querySelector('#cookies-title').focus()
}

preferences.hidden = false
preferences.addEventListener('click', openSettings)
document.querySelector('#accept').addEventListener('click', () => choose('allow'))
document.querySelector('#decline').addEventListener('click', () => choose('deny'))
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    notice.textContent = ''
    applyChoice(readChoice())
  }
})
window.addEventListener('pageshow', event => {
  if (event.persisted) applyChoice(readChoice())
})
applyChoice(readChoice())
if (location.hash === '#cookies') openSettings()
