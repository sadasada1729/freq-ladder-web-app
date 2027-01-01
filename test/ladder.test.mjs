import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlan, formatTime } from '../public/ladder.js'
import { startTone } from '../public/tone.js'

const defaults = { low: 440, high: 700, increment: 100, interval: 0.25, direction: 'up' }
const frequencies = plan => Array.from({ length: plan.count }, (_, i) => plan.frequencyAt(i))

test('割り切れないときは最後のステップで上限または下限に合わせる', () => {
  assert.deepEqual(frequencies(createPlan(defaults)), [440, 540, 640, 700])
  assert.deepEqual(frequencies(createPlan({ ...defaults, direction: 'down' })), [700, 600, 500, 440])
})

test('割り切れるときは終点を重複させない', () => {
  const plan = createPlan({ ...defaults, high: 740 })
  assert.deepEqual(frequencies(plan), [440, 540, 640, 740])
  assert.equal(plan.duration, 1)
})

test('変化幅が範囲を超える場合は両端を1回ずつ再生する', () => {
  assert.deepEqual(frequencies(createPlan({ ...defaults, increment: 500 })), [440, 700])
})

test('最小間隔、最大範囲でも表示と周波数のずれがない', () => {
  const plan = createPlan({ ...defaults, low: 50, high: 10000, increment: 1, interval: 0.01 })
  assert.equal(plan.count, 9951)
  for (let i = 0; i < plan.count; i++) {
    assert.equal(plan.frequencyAt(i), 50 + i)
    assert.equal(plan.stepAt(plan.startOf(i)), i)
  }
  assert.equal(plan.duration, 99.51)
  assert.equal(plan.stepAt(plan.duration), 9950)
})

test('範囲外・空欄・逆転・精度を超えた設定を拒否する', () => {
  for (const invalid of [
    { low: 49 }, { low: 700 }, { low: 701 }, { low: 50.5 }, { high: 10001 },
    { high: NaN }, { increment: 0 }, { increment: -1 }, { increment: 0.5 },
    { interval: 0 }, { interval: -0.1 }, { interval: 0.001 }, { interval: Infinity },
  ]) {
    assert.throws(() => createPlan({ ...defaults, ...invalid }), RangeError)
  }
})

test('小数秒を含む時間表示', () => {
  assert.equal(formatTime(60), '1:00')
  assert.equal(formatTime(1.15, true), '0:01.15')
  assert.equal(formatTime(125.507, true), '2:05.50')
})

test('音声クロックに全ステップを予約し、最後の音も同じ長さにする', () => {
  const events = []
  const oscillator = {
    connect: node => node,
    frequency: { setValueAtTime: (hz, time) => events.push([hz, time]) },
    start(time) { this.startTime = time },
    stop(time) { this.endTime = time },
  }
  const context = {
    currentTime: 7,
    createOscillator: () => oscillator,
    createGain: () => ({
      connect: node => node,
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {} },
    }),
  }
  startTone(context, createPlan(defaults), 20, () => {})
  const start = oscillator.startTime
  assert.equal(oscillator.type, 'sine')
  assert.deepEqual(events, [[440, start], [540, start + 0.25], [640, start + 0.5], [700, start + 0.75]])
  assert.equal(oscillator.endTime, start + 1)
})
