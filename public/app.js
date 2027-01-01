import { createPlan, formatTime } from './ladder.js'
import { startTone } from './tone.js'
import { drawWave } from './wave.js'

const $ = selector => document.querySelector(selector)
const form = $('form')
const volume = $('#volume')
const toggle = $('#toggle')
const error = $('#error')
const canvas = $('canvas')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let plan
let tone
let starting
let frame
let previousVolume = volume.value
let phase = 0

function setState(state) {
  const playing = state === 'playing'
  const labels = { idle: '待機中', starting: '準備中', playing: '再生中', paused: '一時停止中', done: '再生完了' }
  $('.status').textContent = labels[state]
  $('.status').dataset.state = state
  $('fieldset').disabled = Boolean(tone || starting)
  $('#rewind').disabled = state === 'idle'
  toggle.disabled = !plan || Boolean(starting)
  $('#toggle span').textContent = playing ? '一時停止' : state === 'paused' ? '再開' : '再生'
  $('#toggle use').setAttribute('href', playing ? '#pause' : '#play')
}

function updateDisplay(elapsed = 0) {
  const fraction = plan && !Number.isInteger(plan.duration)
  const elapsedText = formatTime(elapsed, fraction)
  if ($('#elapsed').textContent !== elapsedText) $('#elapsed').textContent = elapsedText
  $('progress').value = plan ? Math.min(1, elapsed / plan.duration) : 0
  const step = plan?.stepAt(elapsed)
  const frequency = String(plan?.frequencyAt(step) ?? '—')
  if ($('#frequency').textContent !== frequency) $('#frequency').textContent = frequency
  const position = plan ? String(step + 1) : '—'
  if ($('#position').textContent !== position) $('#position').textContent = position
}

function animate() {
  const time = Math.min(tone.elapsed(), plan.duration)
  updateDisplay(time)
  if (!reducedMotion.matches) {
    phase = time * 2
    drawWave(canvas, phase)
  }
  frame = requestAnimationFrame(animate)
}

function resetPlayback() {
  cancelAnimationFrame(frame)
  starting?.close()
  starting = null
  tone?.stop()
  tone = null
  phase = 0
  drawWave(canvas, phase)
  updateDisplay(0)
  setState('idle')
}

function completePlayback() {
  cancelAnimationFrame(frame)
  tone.context.close()
  tone = null
  updateDisplay(plan.duration)
  setState('done')
  window.dispatchEvent(new Event('tone_complete'))
}

function configure() {
  try {
    plan = createPlan({
      low: $('#low').valueAsNumber,
      high: $('#high').valueAsNumber,
      increment: $('#increment').valueAsNumber,
      interval: $('#interval').valueAsNumber,
      direction: form.elements.direction.value,
    })
    error.textContent = ''
  } catch (err) {
    plan = null
    error.textContent = err.message
  }
  $('#steps').textContent = plan?.count ?? '—'
  $('#duration').textContent = plan ? formatTime(plan.duration, !Number.isInteger(plan.duration)) : '—'
  updateDisplay()
  setState('idle')
}

async function playOrPause() {
  if (toggle.disabled) return
  toggle.disabled = true
  error.textContent = ''
  cancelAnimationFrame(frame)
  const current = tone
  let context
  try {
    if (current) {
      const pausing = current.context.state === 'running'
      if (pausing) await current.context.suspend()
      else await current.context.resume()
      if (tone !== current) return
      setState(pausing ? 'paused' : 'playing')
      if (pausing) {
        updateDisplay(current.elapsed())
        window.dispatchEvent(new Event('tone_pause'))
      } else {
        animate()
      }
    } else {
      context = new AudioContext()
      starting = context
      setState('starting')
      await context.resume()
      if (starting !== context) return
      updateDisplay()
      tone = startTone(context, plan, Number(volume.value), completePlayback)
      starting = null
      setState('playing')
      animate()
      window.dispatchEvent(new Event('tone_start'))
    }
  } catch {
    if (context ? starting !== context : tone !== current) return
    resetPlayback()
    error.textContent = '再生できませんでした。ブラウザの音声設定をご確認ください。'
  }
}

function adjustVolume() {
  const percent = Number(volume.value)
  if (percent > 0) previousVolume = volume.value
  tone?.setVolume(percent)
  volume.style.setProperty('--volume', percent + '%')
  $('#percent').textContent = percent + '%'
  $('#speaker use').setAttribute('href', percent ? '#sound' : '#mute')
  $('#speaker').setAttribute('aria-label', percent ? 'ミュート' : 'ミュート解除')
}

for (const field of document.querySelectorAll('.number')) {
  const input = field.querySelector('input')
  for (const up of [false, true]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = up ? '+' : '−'
    button.setAttribute('aria-label', input.labels[0].textContent + (up ? 'を増やす' : 'を減らす'))
    button.addEventListener('click', () => {
      const steps = input.id === 'interval' ? 10 : 1
      if (up) input.stepUp(steps)
      else input.stepDown(steps)
      configure()
    })
    if (up) field.append(button)
    else field.prepend(button)
  }
}
form.addEventListener('input', configure)
// Wait for the browser to restore the input values after the reset event.
form.addEventListener('reset', () => setTimeout(configure, 0))
form.addEventListener('submit', event => event.preventDefault())
toggle.addEventListener('click', playOrPause)
$('#rewind').addEventListener('click', () => {
  resetPlayback()
  window.dispatchEvent(new Event('tone_reset'))
})
volume.addEventListener('input', adjustVolume)
$('#speaker').addEventListener('click', () => {
  volume.value = Number(volume.value) ? 0 : previousVolume
  adjustVolume()
})
$('#guide').addEventListener('click', () => $('dialog').showModal())
$('dialog button').addEventListener('click', () => $('dialog').close())
$('#theme').addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('dark')
  $('#theme use').setAttribute('href', dark ? '#sun' : '#moon')
  $('#theme').setAttribute('aria-label', (dark ? 'ライト' : 'ダーク') + 'モードに切り替え')
})
window.addEventListener('pagehide', resetPlayback)
new ResizeObserver(() => drawWave(canvas, phase)).observe(canvas)
adjustVolume()
configure()
