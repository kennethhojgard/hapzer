/**
 * Tekstgenkendelse (OCR) af kvitteringer direkte i browseren med Tesseract.js. Gratis og uden
 * server: billedet forlader ikke telefonen. Programmet og den danske ordbog (ca. 4 MB) hentes
 * første gang fra jsDelivr og gemmes derefter i browseren.
 */
export type OcrProgress = (p: { label: string; progress: number }) => void

/** Gør billedet gråt, skarpere og passende stort, så teksten bliver lettere at læse */
async function prepare(file: Blob): Promise<HTMLCanvasElement | Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const target = Math.min(2000, Math.max(1200, bmp.width))
    const scale = target / bmp.width
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return file
    ctx.filter = 'grayscale(1) contrast(1.4)'
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    return canvas
  } catch {
    return file
  }
}

const labels: Record<string, string> = {
  'loading tesseract core': 'Henter tekstgenkendelse…',
  'initializing tesseract': 'Starter…',
  'loading language traineddata': 'Henter dansk ordbog…',
  'initializing api': 'Starter…',
  'recognizing text': 'Læser kvitteringen…',
}

export async function readReceiptImage(file: Blob, onProgress?: OcrProgress): Promise<string> {
  onProgress?.({ label: 'Henter tekstgenkendelse…', progress: 0 })
  const { createWorker, PSM } = await import('tesseract.js')
  const worker = await createWorker('dan', 1, {
    logger: (m: { status: string; progress: number }) => onProgress?.({ label: labels[m.status] ?? 'Arbejder…', progress: m.progress }),
  })
  try {
    // Kvitteringer er én blok tekst (gav de reneste tal i test)
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK })
    const img = await prepare(file)
    const { data } = await worker.recognize(img)
    return data.text
  } finally {
    await worker.terminate()
  }
}
