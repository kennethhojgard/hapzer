import { useRef, useState } from 'react'
import { useData, useRecipe, saveRecipe } from '../store'
import { Sheet } from '../components/Sheet'
import { ingredientToLine, parseIngredientLine } from '../lib/ingredients'
import { commonCuisines } from '../lib/cuisine'
import { proteinLabels } from '../lib/planner'
import type { Protein } from '../types'
import { photoToDataUrl } from '../lib/photo'
import { RecipeImage } from '../components/RecipeImage'
import { Icon } from '../components/Icon'

export function RecipeEditor({ id, onClose, onSaved }: { id?: string; onClose: () => void; onSaved: (id: string) => void }) {
  const existing = useRecipe(id)
  const defaultServings = useData((d) => d.settings.defaultServings)
  const [title, setTitle] = useState(existing?.title ?? '')
  const [cuisine, setCuisine] = useState(existing?.cuisine ?? 'Dansk')
  const [servings, setServings] = useState(existing?.servings ?? defaultServings)
  const [time, setTime] = useState(existing?.timeMinutes ?? 30)
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')
  const [ingredients, setIngredients] = useState(existing?.ingredients.map(ingredientToLine).join('\n') ?? '')
  const [steps, setSteps] = useState(existing?.steps.join('\n') ?? '')
  const [protein, setProtein] = useState<Protein | ''>(existing?.protein ?? '')
  const [url, setUrl] = useState(existing?.url ?? '')
  const [thermomix, setThermomix] = useState(existing?.thermomix ?? false)
  const [image, setImage] = useState(existing?.image ?? '')
  const [error, setError] = useState('')
  const photoRef = useRef<HTMLInputElement>(null)

  const pickPhoto = async (f: File) => {
    try {
      setImage(await photoToDataUrl(f))
    } catch {
      setError('Billedet kunne ikke læses. Prøv et andet.')
    }
  }

  const save = () => {
    if (!title.trim()) return setError('Giv retten et navn.')
    const newId = saveRecipe({
      id: existing?.id,
      createdAt: existing?.createdAt,
      favorite: existing?.favorite ?? false,
      title: title.trim(),
      cuisine: cuisine.trim() || 'Andet',
      servings: Math.max(1, servings),
      timeMinutes: Math.max(0, time),
      tags: tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      ingredients: ingredients.split('\n').map((l) => l.trim()).filter(Boolean).map(parseIngredientLine),
      steps: steps.split('\n').map((l) => l.trim()).filter(Boolean),
      protein: protein || undefined,
      health: existing?.health,
      months: existing?.months,
      builtin: existing?.builtin,
      url: /^https?:\/\//.test(url.trim()) ? url.trim() : undefined,
      thermomix: thermomix || undefined,
      image: image || undefined,
    })
    onSaved(newId)
  }

  return (
    <Sheet title={existing ? 'Rediger opskrift' : 'Ny opskrift'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="photo-field">
          <RecipeImage
            recipe={{ ...(existing ?? { id: '', title, cuisine, servings, timeMinutes: time, ingredients: [], steps: [], tags: [], favorite: false, createdAt: 0 }), protein: protein || existing?.protein, image: image || undefined }}
            size="hero"
          />
          <div className="photo-actions">
            <button type="button" className="btn secondary" onClick={() => photoRef.current?.click()}>
              <Icon name="camera" size={18} /> {image ? 'Skift foto' : 'Tilføj foto'}
            </button>
            {image && (
              <button type="button" className="btn ghost" onClick={() => setImage('')}>
                Fjern foto
              </button>
            )}
          </div>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void pickPhoto(f)
              e.target.value = ''
            }}
          />
        </div>
        <label>
          Navn
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Fx Lasagne" />
        </label>
        <div className="grid-3">
          <label>
            Køkken
            <input className="input" list="cuisines" value={cuisine} onChange={(e) => setCuisine(e.target.value)} />
            <datalist id="cuisines">
              {commonCuisines.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label>
            Personer
            <input className="input" type="number" min={1} value={servings} onChange={(e) => setServings(Number(e.target.value))} />
          </label>
          <label>
            Minutter
            <input className="input" type="number" min={0} value={time} onChange={(e) => setTime(Number(e.target.value))} />
          </label>
        </div>
        <label>
          Hovedingrediens <span className="hint">bruges til at give en varieret uge</span>
          <select className="input" value={protein} onChange={(e) => setProtein(e.target.value as Protein | '')}>
            <option value="">Gæt ud fra ingredienserne</option>
            {(Object.keys(proteinLabels) as Protein[]).map((p) => (
              <option key={p} value={p}>
                {proteinLabels[p]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Link til opskriften <span className="hint">fx fra Cookidoo</span>
          <input className="input" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://cookidoo.dk/…" />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={thermomix} onChange={(e) => setThermomix(e.target.checked)} />
          Kan laves i Thermomix
        </label>
        <label>
          Mærker <span className="hint">adskilt med komma, fx vegetar, hurtig</span>
          <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} />
        </label>
        <label>
          Ingredienser <span className="hint">én pr. linje, fx "500 g hakket oksekød"</span>
          <textarea className="input" rows={8} value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
        </label>
        <label>
          Fremgangsmåde <span className="hint">ét trin pr. linje</span>
          <textarea className="input" rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary full" type="submit">
          Gem opskrift
        </button>
      </form>
    </Sheet>
  )
}
