import test from 'node:test'
import assert from 'node:assert/strict'
import { createMetrics } from '../public/metrics.js'

const id = 'G-YSL8Y5KMGZ'

function fixture(url = 'https://freq-ladder.web.app/?secret=123#cookies') {
  const scripts = []
  const cookies = []
  const browser = new EventTarget()
  browser.location = new URL(url)
  browser.document = {
    referrer: 'https://example.org/path?query=123',
    createElement(type) {
      assert.equal(type, 'script')
      return {}
    },
    head: { append: script => scripts.push(script) },
    set cookie(value) { cookies.push(value) },
  }
  return {
    ...createMetrics(browser), browser, scripts, cookies,
    emit: name => browser.dispatchEvent(new Event(name)),
    calls: type => (browser.dataLayer || []).filter(item => item[0] === type).map(item => [...item]),
  }
}

test('ローカル・プレビュー・非 HTTPS・類似ホストでは許可してもタグを読まない', () => {
  for (const origin of [
    'http://localhost:8021', 'http://127.0.0.1:5021', 'https://freq-ladder--pr-2.web.app',
    'http://freq-ladder.web.app', 'https://freq-ladder.web.app.example.org',
  ]) {
    const m = fixture(origin)
    assert.equal(m.available, false)
    m.setConsent(true)
    m.emit('tone_start')
    assert.deepEqual(m.scripts, [])
    assert.equal(m.browser.dataLayer, undefined)
  }
})

test('未選択・拒否では通信せず、許可以前の操作も後で送らない', () => {
  const m = fixture()
  m.emit('tone_start')
  m.setConsent(false)
  m.emit('tone_complete')
  assert.equal(m.browser.dataLayer, undefined)
  assert.equal(m.scripts.length, 0)
  assert.deepEqual(m.cookies, [])
  m.setConsent(true)
  m.scripts[0].onload()
  assert.deepEqual(m.calls('event'), [])
})

test('両方の本番ドメインで一度だけ初期化し、広告機能を無効化する', () => {
  for (const hostname of ['freq-ladder.web.app', 'freq-ladder.firebaseapp.com']) {
    const m = fixture('https://' + hostname + '/?secret=123#cookies')
    m.setConsent(true)
    m.setConsent(true)
    assert.equal(m.scripts.length, 1)
    assert.equal(m.scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=' + id)
    m.scripts[0].onload()
    m.setConsent(true)
    assert.deepEqual(m.calls('consent'), [['consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }]])
    assert.deepEqual(m.calls('config'), [['config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false, cookie_domain: hostname,
      page_location: 'https://' + hostname + '/', page_referrer: 'https://example.org',
    }]])
  }
})

test('タグ読み込み中の開始操作を含めて、指定した4操作の名前だけを送る', () => {
  const m = fixture()
  m.setConsent(true)
  m.emit('tone_start')
  m.scripts[0].onload()
  for (const name of ['tone_pause', 'tone_resume', 'tone_step', 'tone_reset', 'tone_complete']) m.emit(name)
  assert.deepEqual(m.calls('event'), [
    ['event', 'tone_start'], ['event', 'tone_pause'], ['event', 'tone_reset'], ['event', 'tone_complete'],
  ])
})

test('読み込み中の同意撤回で保留中の操作とページビューを破棄する', () => {
  const m = fixture()
  m.setConsent(true)
  m.emit('tone_start')
  m.setConsent(false)
  m.scripts[0].onload()
  assert.deepEqual(m.calls('config'), [])
  m.setConsent(true)
  assert.equal(m.scripts.length, 1)
  assert.equal(m.calls('config').length, 1)
  assert.deepEqual(m.calls('event'), [])
})

test('撤回すると計測を止め Cookie を削除し、再許可で二重計測しない', () => {
  const m = fixture()
  m.setConsent(true)
  m.scripts[0].onload()
  m.setConsent(false)
  assert.equal(m.browser['ga-disable-' + id], true)
  assert.deepEqual(m.cookies.map(item => item.split('=')[0]), ['_ga', '_ga_YSL8Y5KMGZ'])
  assert.ok(m.cookies.every(item => item.includes('Max-Age=0')))
  m.emit('tone_reset')
  m.setConsent(true)
  assert.equal(m.browser['ga-disable-' + id], false)
  m.emit('tone_start')
  assert.deepEqual(m.calls('event'), [['event', 'tone_start']])
  assert.equal(m.calls('config').length, 1)
})

test('タグの読み込み失敗時に操作を破棄し、再試行できる', () => {
  const m = fixture()
  m.setConsent(true)
  m.emit('tone_start')
  m.scripts[0].onerror()
  m.emit('tone_reset')
  m.setConsent(true)
  m.scripts[1].onload()
  assert.deepEqual(m.calls('event'), [])
})
