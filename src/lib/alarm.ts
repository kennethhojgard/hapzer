import timerSound from '../assets/lyde/timer.mp3?inline'

/** Alarmlyd til timeren: jinglens tre toner to gange (Kenneth valgte lyd A 29/12). Filen ligger i koden, så den også virker uden net */
let ctx: AudioContext | null = null
let sound: AudioBuffer | null = null
let loading = false

const loadSound = (ac: AudioContext) => {
  if (sound || loading) return
  loading = true
  const raw = atob(timerSound.slice(timerSound.indexOf(',') + 1))
  ac.decodeAudioData(Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer)
    .then((b) => (sound = b))
    // Kan lyden ikke læses, bruges bippene
    .catch(() => (loading = false))
}

/** Skal kaldes ved et tryk (fx "Start 40 min"), ellers må browseren ikke spille lyd senere */
export const unlockAlarm = () => {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
    loadSound(ctx)
  } catch {
    ctx = null
  }
}

/** Tre korte bip, hvis lydfilen ikke kan bruges */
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

/** Afspiller lyden og giver en funktion, der stopper den med det samme */
const play = (): (() => void) => {
  if (!ctx || !sound) {
    beeps()
    return () => {}
  }
  const src = ctx.createBufferSource()
  src.buffer = sound
  src.connect(ctx.destination)
  src.start()
  return () => src.stop()
}

/** Ringer og vibrerer hvert 2,6 sekund, til den stoppes (højst 2 minutter). Giver en stop-funktion */
export const startAlarm = (): (() => void) => {
  unlockAlarm()
  let silence = () => {}
  const ring = () => {
    silence = play()
    navigator.vibrate?.([250, 80, 250, 80, 250])
  }
  ring()
  const id = setInterval(ring, 2600)
  const limit = setTimeout(() => clearInterval(id), 120_000)
  return () => {
    clearInterval(id)
    clearTimeout(limit)
    silence()
    navigator.vibrate?.(0)
  }
}
