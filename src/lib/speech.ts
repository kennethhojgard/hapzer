import { priceKeys } from './prices'
import { STAPLE_CATALOG, stapleName } from './staples'

/**
 * Tale til indkøbslisten via browserens egen talegenkendelse (Web Speech API, gratis).
 * Chrome på Android og Safari på iPhone kan dansk. Andre browsere får ingen mikrofon-knap.
 */

interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort?(): void
}

type RecognitionCtor = new () => Recognition

const ctor = (): RecognitionCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const speechSupported = () => typeof window !== 'undefined' && !!ctor()

/** iPhone/iPad. På iPhone er talegenkendelse i web-apps ustabil, især når appen ligger på hjemmeskærmen */
export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export const IOS_HINT = 'Det virkede ikke her. Tryk i feltet og brug mikrofonen på tastaturet i stedet. Sig fx "tandpasta, mælk og æg".'

export const MIC_BLOCKED = 'Mikrofonen er blokeret for Hapzer. Hold fingeren på Hapzer-ikonet, tryk ⓘ, vælg Tilladelser → Mikrofon → Tillad, og prøv igen.'

/**
 * Bed telefonen om lov til mikrofonen, så den viser sin "Må Hapzer bruge mikrofonen?"-boks.
 * Har man sagt nej før, spørger telefonen ikke igen, og så får man en forklaring i stedet
 */
export async function askMicrophone(): Promise<'ok' | 'blocked'> {
  if (!navigator.mediaDevices?.getUserMedia) return 'ok' // talegenkendelsen spørger selv
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach((t) => t.stop())
    return 'ok'
  } catch (e) {
    const name = (e as { name?: string }).name
    return name === 'NotAllowedError' || name === 'SecurityError' ? 'blocked' : 'ok'
  }
}

export const KEYBOARD_HINT = 'Jeg kunne ikke høre noget. Prøv igen, eller tryk i feltet og brug mikrofonen på tastaturet.'

/**
 * Lyt efter én sætning. onInterim viser, hvad der høres undervejs; onText får den endelige tekst
 * (højst én gang); onError en dansk forklaring; onEnd kaldes præcis én gang til sidst.
 * Nogle telefoner sender aldrig "slut", så vi stopper selv efter en kort pause eller 12 sekunder.
 * Returnerer en funktion, der stopper og bruger det, der er hørt indtil nu.
 */
export function listen(
  onText: (text: string) => void,
  onError: (msg: string) => void,
  onEnd: () => void,
  onInterim: (text: string) => void = () => {},
): () => void {
  const C = ctor()
  if (!C) {
    onError('Din browser kan ikke tale-genkendelse.')
    onEnd()
    return () => {}
  }
  const r = new C()
  r.lang = 'da-DK'
  r.interimResults = true
  r.maxAlternatives = 1
  let heard = ''
  let finished = false
  let silence: ReturnType<typeof setTimeout> | undefined
  const finish = (err?: string) => {
    if (finished) return
    finished = true
    clearTimeout(silence)
    clearTimeout(hard)
    try {
      r.abort ? r.abort() : r.stop()
    } catch {
      /* allerede stoppet */
    }
    if (heard) onText(heard)
    else if (err) onError(err)
    onEnd()
  }
  const hard = setTimeout(() => finish(isIOS() ? IOS_HINT : KEYBOARD_HINT), 12000)
  r.onresult = (e) => {
    const results = Array.from(e.results)
    heard = results
      .map((res) => res[0]?.transcript ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    onInterim(heard)
    clearTimeout(silence)
    const final = !!results[results.length - 1]?.isFinal
    silence = setTimeout(() => finish(), final ? 300 : 1800)
  }
  r.onerror = (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') finish(KEYBOARD_HINT)
    else if (isIOS()) finish(IOS_HINT)
    else if (e.error === 'not-allowed') finish(MIC_BLOCKED)
    else if (e.error === 'service-not-allowed') finish('Telefonens talegenkendelse er ikke tilgængelig. Brug mikrofonen på tastaturet i stedet.')
    else if (e.error === 'network') finish('Tale kræver internet. Tjek forbindelsen, eller brug mikrofonen på tastaturet.')
    else finish(KEYBOARD_HINT)
  }
  r.onend = () => finish(KEYBOARD_HINT)
  try {
    r.start()
  } catch {
    finish('Tryk på mikrofonen for at starte.')
  }
  return () => finish(KEYBOARD_HINT)
}

/**
 * "Smid tandpasta, mælk og 2 l juice på indkøbslisten" → ["tandpasta", "mælk", "2 l juice"]
 */
export function spokenItems(text: string): string[] {
  const t = text
    .toLowerCase()
    .replace(/[.!?]+$/g, '')
    .replace(/^(hej\s+)?(hapzer[,\s]+)?/, '')
    .replace(/^(smid|sæt|skriv|tilføj|læg|put)\s+/, '')
    .replace(/\s+(på|til|i)\s+(min\s+|vores\s+|den\s+)?(indkøbs)?liste(n)?$/, '')
    .replace(/\s+(på|til)\s+(indkøb|listen)$/, '')
  return t
    .split(/\s*,\s*|\s+og\s+|\s+plus\s+|\n/)
    .map((s) => s.trim().replace(/^(noget|nogle|lidt)\s+/, ''))
    .flatMap(splitRun)
    .map((s) => s.replace(/^(en|et|to|tre|fire|fem|seks|syv|otte|ni|ti|halv|halvanden)\s+(?=\S)/, (w) => WORD_NUM[w.trim()] + ' '))
    .filter((s) => s.length > 1)
}

const WORD_NUM: Record<string, string> = { en: '1', et: '1', to: '2', tre: '3', fire: '4', fem: '5', seks: '6', syv: '7', otte: '8', ni: '9', ti: '10', halv: '0,5', halvanden: '1,5' }
const NUM = /^(\d+([.,]\d+)?|en|et|to|tre|fire|fem|seks|syv|otte|ni|ti|halv|halvanden)$/
const UNIT = /^(l|liter|kg|kilo|g|gram|ml|dl|pakke|pakker|pk|pose|poser|dåse|dåser|stk|styk|bakke|bakker|glas|flaske|flasker|net|bundt|rulle|ruller|tube|bæger)$/

let dict: Set<string> | undefined
const known = () =>
  (dict ??= new Set([...priceKeys(), ...STAPLE_CATALOG.map((x) => stapleName(x.line))].map((k) => k.toLowerCase())))

/** Er ordene en vare vi kender, evt. i flertal: "bananer" → banan, "æblerne" → æble */
const isFood = (words: string[]) => {
  const w = words.join(' ')
  const k = known()
  if (k.has(w)) return true
  for (const end of ['er', 'r', 'e', 'en', 'et', 'erne', 'ne', 's']) if (w.endsWith(end) && k.has(w.slice(0, -end.length))) return true
  return [...k].some((key) => key.length >= 4 && (w === key + 'er' || w === key + 'e'))
}

/**
 * Tale har sjældent kommaer: "tandpasta mælk æg" → ["tandpasta", "mælk", "æg"].
 * Deles kun, hvis hele stykket kan dækkes af kendte varer (evt. med mængde foran),
 * ellers beholdes det samlet, fx "hakket oksekød" eller noget vi ikke kender
 */
function splitRun(chunk: string): string[] {
  const words = chunk.split(/\s+/).filter(Boolean)
  if (words.length < 2) return [chunk]
  // best[i] = færrest varer, der dækker words[0..i)
  const best: (string[] | undefined)[] = [[]]
  for (let i = 0; i < words.length; i++) {
    const prev = best[i]
    if (!prev) continue
    let j = i
    if (NUM.test(words[j])) j++
    if (j < words.length && UNIT.test(words[j])) j++
    for (let end = j + 1; end <= Math.min(words.length, j + 3); end++) {
      if (!isFood(words.slice(j, end))) continue
      const cand = [...prev, words.slice(i, end).join(' ')]
      if (!best[end] || best[end]!.length > cand.length) best[end] = cand
    }
  }
  return best[words.length] ?? [chunk]
}
