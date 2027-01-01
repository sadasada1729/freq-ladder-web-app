export function createPlan({ low, high, increment, interval, direction }) {
  if (!Number.isInteger(low) || !Number.isInteger(high) || low < 50 || high > 10000 || low >= high) {
    throw new RangeError('50〜10,000 Hz の整数で、下限を上限より小さくしてください。')
  }
  if (!Number.isSafeInteger(increment) || increment < 1) {
    throw new RangeError('変化幅には 1 Hz 以上の整数を入力してください。')
  }
  const count = Math.ceil((high - low) / increment) + 1
  const ticks = Math.round(interval * 100)
  if (ticks <= 0 || ticks / 100 !== interval || !Number.isSafeInteger(count * ticks)) {
    throw new RangeError('時間間隔には 0.01 秒以上の数値を小数第 2 位までで入力してください。')
  }
  const up = direction === 'up'
  return {
    count,
    duration: count * ticks / 100,
    startOf: index => index * ticks / 100,
    stepAt: elapsed => Math.min(count - 1, Math.floor((elapsed * 100 + 1e-6) / ticks)),
    frequencyAt(index) {
      const offset = Math.min(index * increment, high - low)
      return up ? low + offset : high - offset
    },
  }
}

export function formatTime(seconds, showFraction = false) {
  const ticks = Math.floor(seconds * 100 + 1e-6)
  const whole = Math.floor(ticks / 100)
  const minutes = Math.floor(whole / 60)
  const remainder = String(whole % 60).padStart(2, '0')
  const fraction = showFraction ? '.' + String(ticks % 100).padStart(2, '0') : ''
  return minutes + ':' + remainder + fraction
}
