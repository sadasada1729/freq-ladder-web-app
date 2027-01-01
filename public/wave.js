// Decorative sine ribbon. Its phase follows playback time, not the audio sample rate.
export function drawWave(canvas, phase) {
  const ratio = Math.min(window.devicePixelRatio, 2)
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (canvas.width !== width * ratio || canvas.height !== height * ratio) {
    canvas.width = width * ratio
    canvas.height = height * ratio
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const color = ctx.createLinearGradient(0, 0, width, 0)
  color.addColorStop(0, '#2ce7b500')
  color.addColorStop(0.23, '#30efc4')
  color.addColorStop(0.58, '#52f6e2')
  color.addColorStop(0.86, '#49c5ff')
  color.addColorStop(1, '#42baf090')
  ctx.strokeStyle = color
  const amplitude = Math.min(height * 0.38, width * 0.22)
  const cycles = width < 340 ? 1.9 : 2.8
  for (let line = 35; line >= 0; line--) {
    const t = line / 35
    ctx.lineWidth = line ? 1 : 2.6
    ctx.globalAlpha = line ? 0.1 + 0.35 * (1 - t) ** 3 : 1
    ctx.shadowBlur = line ? 0 : 11
    ctx.shadowColor = '#00fbdc'
    ctx.beginPath()
    for (let x = 0; x <= width; x += 2) {
      const u = x / width
      const angle = (u - 0.32) * cycles * Math.PI * 2 - phase
      const envelope = Math.sin(u * Math.PI * 0.93) ** 1.6
      const depth = t * (1.6 + 0.65 * Math.cos(u * 9 + phase))
      const wave = Math.sin(angle - depth) * (1 - t * 0.45)
      ctx.lineTo(x, height * 0.53 + amplitude * envelope * wave)
    }
    ctx.stroke()
  }
}
