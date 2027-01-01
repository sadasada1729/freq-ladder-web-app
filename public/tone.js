// Keep the volume control independent of the fades at the ends of the tone.
function level(percent) {
  return 0.2 * (percent / 100) ** 2
}

export function startTone(context, plan, volume, onEnd) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  const output = context.createGain()
  oscillator.type = 'sine'
  oscillator.connect(envelope).connect(output).connect(context.destination)
  output.gain.value = level(volume)

  // Schedule the entire ladder on the audio clock, including the final hold.
  // There are at most 9,951 frequencies, even at the smallest step size.
  const start = context.currentTime + 0.04
  const end = start + plan.duration
  for (let i = 0; i < plan.count; i++) {
    oscillator.frequency.setValueAtTime(plan.frequencyAt(i), start + plan.startOf(i))
  }
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(1, start + 0.005)
  envelope.gain.setValueAtTime(1, end - 0.005)
  envelope.gain.linearRampToValueAtTime(0, end)
  oscillator.onended = onEnd
  oscillator.start(start)
  oscillator.stop(end)

  return {
    context,
    elapsed: () => Math.max(0, context.currentTime - start),
    setVolume(percent) {
      output.gain.setTargetAtTime(level(percent), context.currentTime, 0.008)
    },
    stop() {
      oscillator.onended = null
      if (context.state === 'running') {
        output.gain.setTargetAtTime(0, context.currentTime, 0.002)
        oscillator.stop(context.currentTime + 0.015)
        oscillator.onended = () => context.close()
      } else {
        context.close()
      }
    },
  }
}
