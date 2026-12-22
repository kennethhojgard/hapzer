/** Alarmlyd til timeren. Laves med Web Audio, så der ikke skal hentes en lydfil */
let ctx: AudioContext | null = null

/** Skal kaldes ved et tryk (fx "Start 40 min"), ellers må browseren ikke spille lyd senere */
export const unlockAlarm = () => {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

/** Tre korte bip */
const beeps = () => {
  if (!ctx) return
  const t0 = ctx.currentTime + 0.02
  for (let k = 0; k < 3; k++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    const t = t0 + k * 0.28
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.22)
  }
}

/** Bipper og vibrerer hvert 1,5 sekund, til den stoppes (højst 2 minutter). Giver en stop-funktion */
export const startAlarm = (): (() => void) => {
  unlockAlarm()
  const ring = () => {
    beeps()
    navigator.vibrate?.([250, 80, 250, 80, 250])
  }
  ring()
  const id = setInterval(ring, 1500)
  const limit = setTimeout(() => clearInterval(id), 120_000)
  return () => {
    clearInterval(id)
    clearTimeout(limit)
    navigator.vibrate?.(0)
  }
}
