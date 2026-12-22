/**
 * Tale til indkøbslisten via browserens egen talegenkendelse (Web Speech API, gratis).
 * Chrome på Android og Safari på iPhone kan dansk. Andre browsere får ingen mikrofon-knap.
 */

interface Recognition {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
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

/**
 * Lyt efter én sætning. onText får det, der blev sagt; onError en dansk forklaring.
 * Returnerer en funktion, der stopper lytningen
 */
export function listen(onText: (text: string) => void, onError: (msg: string) => void, onEnd: () => void): () => void {
  const C = ctor()
  if (!C) {
    onError('Din browser kan ikke tale-genkendelse.')
    onEnd()
    return () => {}
  }
  const r = new C()
  r.lang = 'da-DK'
  r.interimResults = false
  r.maxAlternatives = 1
  r.onresult = (e) => {
    const text = Array.from(e.results)
      .map((res) => res[0]?.transcript ?? '')
      .join(' ')
      .trim()
    if (text) onText(text)
  }
  r.onerror = (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') onError('Jeg hørte ikke noget. Prøv igen.')
    else if (isIOS()) onError(IOS_HINT)
    else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') onError('Giv Hapzer lov til at bruge mikrofonen, og prøv igen.')
    else onError('Tale-genkendelsen virkede ikke. Prøv igen.')
  }
  r.onend = onEnd
  try {
    r.start()
  } catch {
    onError('Tryk på mikrofonen for at starte.')
    onEnd()
  }
  return () => r.stop()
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
    .map((s) => s.trim().replace(/^(noget|nogle|lidt|en|et)\s+/, ''))
    .filter((s) => s.length > 1)
}
