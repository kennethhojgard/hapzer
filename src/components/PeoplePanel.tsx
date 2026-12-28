import { DateField } from './Pickers'
import { useState } from 'react'
import { askConfirm, showAlert } from './Dialog'
import type { ActivityLevel, Allergen, Person } from '../types'
import { setFriends, setPeople, useData, useRecipes } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { canonicalId } from '../data/duplicates'
import { activityLabels, ageLabel, formatPortions, householdPortions, personFactor } from '../lib/portions'
import { ALLERGENS, allergenLabel } from '../lib/allergens'
import { LUNCH_DAYS } from '../lib/lunchbox'
import { DISLIKE_GROUPS, dislikeById } from '../lib/dislikes'
import { uid } from '../lib/id'
import { RELATIONS, relationLabel } from '../lib/relations'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { canShareFriends, pushFriend, shareFriend, unshareFriend } from '../sync/friends'
import { useSync } from '../sync/sync'
import './household.css'

const toggle = <T,>(list: T[] | undefined, v: T): T[] => {
  const l = list ?? []
  return l.includes(v) ? l.filter((x) => x !== v) : [...l, v]
}

/** Personerne i husstanden: alder, aktivitet, allergier og fravalg. Styrer portioner og forslag */
export function PeoplePanel() {
  const people = useData((d) => d.settings.people) ?? []
  const [editing, setEditing] = useState<Person | null>(null)
  const total = householdPortions(people)

  const save = (p: Person) => {
    const exists = people.some((x) => x.id === p.id)
    setPeople(exists ? people.map((x) => (x.id === p.id ? p : x)) : [...people, p])
  }

  return (
    <div className="panel">
      <h3>Personer i husstanden</h3>
      <p className="subtle">
        Alder og aktivitet giver de rigtige portioner. Allergier og fravalg holder retter ude af forslagene.
      </p>
      {people.length > 0 && (
        <ul className="person-list">
          {people.map((p) => (
            <PersonRow key={p.id} p={p} onClick={() => setEditing(p)} />
          ))}
        </ul>
      )}
      {total != null && (
        <div className="portion-total">
          <span>Portioner til en aftensmad</span>
          <strong>{formatPortions(total)}</strong>
        </div>
      )}
      <button className="btn secondary" onClick={() => setEditing({ id: uid(), name: '', activity: 'normal' })}>
        <Icon name="plus" size={18} /> Tilføj person
      </button>
      {editing && (
        <PersonSheet
          person={editing}
          isNew={!people.some((p) => p.id === editing.id)}
          onSave={(p) => {
            save(p)
            setEditing(null)
          }}
          onDelete={() => {
            setPeople(people.filter((p) => p.id !== editing.id))
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

const personNotes = (p: Person, household?: Person[]) =>
  [
    p.friend ? relationLabel(p, household) : '',
    ageLabel(p.birthDate),
    p.activity && p.activity !== 'normal' ? activityLabels[p.activity].toLowerCase() : '',
    ...(p.allergens ?? []).map(allergenLabel),
    p.lunchbox?.length ? 'frokost hjemmefra' : '',
    ...(p.dislikes ?? []).map((d) => `ikke ${dislikeById(d)?.label.toLowerCase() ?? d}`),
  ].filter(Boolean)

function PersonRow({ p, onClick, badge }: { p: Person; onClick: () => void; badge?: string }) {
  const household = useData((d) => d.settings.people)
  return (
    <li>
      <button className="person-row" onClick={onClick} title={`Ret ${p.name || 'personen'}`}>
        <span className="person-avatar">{p.name.charAt(0).toUpperCase() || '?'}</span>
        <span className="person-info">
          <strong>{p.name || 'Uden navn'}</strong>
          <span className="hint">{personNotes(p, household).join(' · ') || 'Tryk for at tilføje alder'}</span>
        </span>
        <span className="portion-badge">{badge ?? formatPortions(personFactor(p))}</span>
        {/* Viser, at personen kan rettes. Hele rækken er knappen (Kenneth 28/12) */}
        <span className="person-edit">
          <Icon name="edit" size={18} />
        </span>
      </button>
    </li>
  )
}

/** Venner og familie: samme præferencer som husstanden, men tæller kun med på dage hvor de er valgt */
export function FriendsPanel() {
  const friends = useData((d) => d.settings.friends) ?? []
  const [editing, setEditing] = useState<Person | null>(null)
  const [open, setOpen] = useState(false)

  const save = (p: Person) => {
    const exists = friends.some((x) => x.id === p.id)
    setFriends(exists ? friends.map((x) => (x.id === p.id ? p : x)) : [...friends, p])
    void pushFriend(p)
  }

  return (
    <div className="panel">
      <h3>Venner og familie</h3>
      {friends.length === 0 && (
        <p className="subtle">
          Dem, der tit kommer til middag. Vælg dem på dagen under "Hvem spiser med".
        </p>
      )}
      {friends.length > 0 && (
        <button className="friend-summary" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="friend-stack" aria-hidden="true">
            {friends.slice(0, 3).map((p) => (
              <span key={p.id} className="person-avatar small">
                {p.name.charAt(0).toUpperCase() || '?'}
              </span>
            ))}
            {friends.length > 3 && <span className="person-avatar small more">+{friends.length - 3}</span>}
          </span>
          <span className="friend-summary-text">{friends.length === 1 ? '1 person' : `${friends.length} personer`}</span>
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={20} />
        </button>
      )}
      {friends.length > 0 && open && (
        <ul className="person-list">
          {friends.map((p) => (
            <PersonRow key={p.id} p={p} onClick={() => setEditing(p)} badge={p.shareToken ? '🔗' : formatPortions(personFactor(p))} />
          ))}
        </ul>
      )}
      <button className="btn secondary" onClick={() => setEditing({ id: uid(), name: '', activity: 'normal', friend: true })}>
        <Icon name="plus" size={18} /> Tilføj ven eller familie
      </button>
      {editing && (
        <PersonSheet
          person={editing}
          isNew={!friends.some((p) => p.id === editing.id)}
          friend
          onPersist={save}
          onSave={(p) => {
            save(p)
            setEditing(null)
          }}
          onDelete={() => {
            void unshareFriend(editing)
            setFriends(friends.filter((p) => p.id !== editing.id))
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

/** Navn, alder, aktivitet, allergier og fravalg. Bruges også på vennens egen side */
export function PersonFields({ p, set, isNew, relation, friend }: { p: Person; set: (patch: Partial<Person>) => void; isNew: boolean; relation?: boolean; friend?: boolean }) {
  // Venner og familie spiser kun med en gang imellem, så deres aktivitetsniveau vurderes ikke
  const guest = friend || relation || p.friend
  const factor = personFactor(p)
  const today = new Date().toISOString().slice(0, 10)
  return (
    <>
      <section className="person-card">
        <label>
          Navn
          <input className="input" value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="Skriv navn" autoFocus={isNew} />
        </label>
        {relation && <RelationField p={p} set={set} />}
        <label>
          Fødselsdato
          <DateField max={today} clearable value={p.birthDate ?? ''} onChange={(v) => set({ birthDate: v || undefined })} />
        </label>
        <div className="person-field">
          <span className="fact-label">Køn</span>
          <div className="segmented compact">
            {(
              [
                [undefined, 'Ikke angivet'],
                ['k', 'Kvinde'],
                ['m', 'Mand'],
              ] as const
            ).map(([v, l]) => (
              <button key={l} className={p.sex === v ? 'on' : ''} onClick={() => set({ sex: v })}>
                {l}
              </button>
            ))}
          </div>
        </div>
        {!guest && (
          <div className="person-field">
            <span className="fact-label">Aktivitet i hverdagen</span>
            <div className="chip-row">
              {(Object.keys(activityLabels) as ActivityLevel[]).map((a) => (
                <button key={a} className={`chip${(p.activity ?? 'normal') === a ? ' on' : ''}`} onClick={() => set({ activity: a })}>
                  {activityLabels[a]}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="toast-inline">
          {p.name || 'Personen'} spiser ca. {formatPortions(factor)} {formatPortions(factor) === '1' ? 'voksenportion' : 'voksenportioner'}
          {p.birthDate ? ` (${ageLabel(p.birthDate)})` : ''}.
        </p>
      </section>

      {!guest && <Lunchbox p={p} set={set} />}

      <section className="person-card">
        <h3>Allergier</h3>
        <p className="hint">Retter med dem bliver ikke foreslået. Tjek altid varedeklarationen.</p>
        <div className="chip-row">
          {ALLERGENS.map((a) => (
            <button
              key={a.id}
              className={`chip${p.allergens?.includes(a.id) ? ' on' : ''}`}
              title={a.hint}
              onClick={() => set({ allergens: toggle<Allergen>(p.allergens, a.id) })}
            >
              {a.icon && <IngredientIcon name={a.icon} size="small" />}
              {a.label}
            </button>
          ))}
        </div>
      </section>

      <section className="person-card">
        <h3>Kan ikke lide</h3>
        <p className="hint">Retter med det bliver ikke foreslået.</p>
        {DISLIKE_GROUPS.map((g) => (
          <div key={g.group}>
            <p className="group-title">{g.group}</p>
            <div className="chip-row">
              {g.items.map((d) => (
                <button key={d.id} className={`chip${p.dislikes?.includes(d.id) ? ' on' : ''}`} onClick={() => set({ dislikes: toggle(p.dislikes, d.id) })}>
                  {d.icon && <IngredientIcon name={d.icon} size="small" />}
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </>
  )
}

/** Livretter: vælges automatisk i madplanen på personens fødselsdag */
function FavoriteRecipes({ p, set }: { p: Person; set: (patch: Partial<Person>) => void }) {
  const recipes = useRecipes()
  const [q, setQ] = useState('')
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const chosen = (p.favoriteRecipes ?? []).map((id) => byId.get(id) ?? byId.get(canonicalId(id))).filter((r) => !!r)
  const term = q.trim().toLowerCase()
  const hits = term
    ? recipes.filter((r) => !isLeftoverDish(r) && !chosen.some((c) => c.id === r.id) && r.title.toLowerCase().includes(term)).slice(0, 6)
    : []
  return (
    <section className="person-card">
      <h3>Livretter</h3>
      <p className="hint">
        {p.birthDate
          ? `På ${p.name ? (/[sxz]$/i.test(p.name) ? `${p.name}'` : `${p.name}s`) : 'personens'} fødselsdag kommer en livret automatisk på madplanen.`
          : 'Skriv fødselsdatoen ovenfor, så kommer en livret automatisk på madplanen på fødselsdagen.'}
      </p>
      {chosen.length > 0 && (
        <div className="chip-row">
          {chosen.map((r) => (
            <button
              key={r.id}
              className="chip active-filter fav-chip"
              onClick={() => set({ favoriteRecipes: (p.favoriteRecipes ?? []).filter((id) => id !== r.id && canonicalId(id) !== r.id) })}
              aria-label={`Fjern ${r.title}`}
            >
              <span className="fav-title">{r.title}</span> <Icon name="close" size={12} />
            </button>
          ))}
        </div>
      )}
      <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Søg efter en ret" />
      {hits.length > 0 && (
        <ul className="fav-hits">
          {hits.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => {
                  set({ favoriteRecipes: [...(p.favoriteRecipes ?? []), r.id] })
                  setQ('')
                }}
              >
                <Icon name="plus" size={16} /> {r.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {term && !hits.length && <p className="hint">Ingen retter passer. Livretter skal være opskrifter i appen.</p>}
    </section>
  )
}

/** Del et link, så vennen selv kan rette sine præferencer */
function ShareFriend({ friend, onShared }: { friend: Person; onShared: (p: Person) => void }) {
  const phase = useSync().phase
  const [busy, setBusy] = useState(false)
  if (phase !== 'ready' || !canShareFriends()) {
    return <p className="hint">Log ind under Indstillinger → Fælles husstand, så kan du sende {friend.name || 'personen'} et link, hvor de selv kan rette.</p>
  }
  const share = async () => {
    setBusy(true)
    try {
      const { friend: withToken, url } = await shareFriend(friend)
      if (withToken !== friend) onShared(withToken)
      const text = `Skriv dine allergier og hvad du ikke kan lide, så vi kan lave mad du kan spise:`
      if (navigator.share) await navigator.share({ title: 'Hapzer', text, url }).catch(() => undefined)
      else {
        await navigator.clipboard.writeText(url)
        showAlert('Linket er kopieret. Send det til ' + (friend.name || 'personen') + '.')
      }
    } catch {
      showAlert('Linket kunne ikke laves. Er 005_venner.sql kørt i Supabase?')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="share-friend">
      <h3>Lad {friend.name || 'personen'} selv rette</h3>
      <p className="hint">
        {friend.shareToken
          ? 'Linket er sendt. Når de retter noget, kommer det med her næste gang appen åbnes.'
          : 'Send et link. De behøver ikke logge ind og kan kun se og rette deres egne præferencer.'}
      </p>
      <button className="btn secondary full" disabled={busy || !friend.name.trim()} onClick={() => void share()}>
        <Icon name="share" size={18} /> {friend.shareToken ? 'Send linket igen' : 'Del link'}
      </button>
    </div>
  )
}

function PersonSheet({
  person,
  isNew,
  friend,
  onSave,
  onPersist,
  onDelete,
  onClose,
}: {
  person: Person
  isNew: boolean
  friend?: boolean
  onSave: (p: Person) => void
  /** Gem uden at lukke arket (når linket deles) */
  onPersist?: (p: Person) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [p, setP] = useState<Person>(person)
  const set = (patch: Partial<Person>) => setP((x) => ({ ...x, ...patch }))

  return (
    <Sheet title={isNew ? (friend ? 'Ny ven eller familie' : 'Ny person') : p.name || 'Person'} onClose={onClose}>
      <div className="form">
        <PersonFields p={p} set={set} isNew={isNew} relation={friend} />
        {!friend && <FavoriteRecipes p={p} set={set} />}

        <button className="btn primary full" disabled={!p.name.trim()} onClick={() => onSave({ ...p, name: p.name.trim() })}>
          Gem
        </button>
        {friend && (
          <ShareFriend
            friend={{ ...p, name: p.name.trim() }}
            onShared={(withToken) => {
              set({ shareToken: withToken.shareToken })
              onPersist?.({ ...p, name: p.name.trim(), shareToken: withToken.shareToken })
            }}
          />
        )}
        {!isNew && (
          <button
            className="btn ghost danger full"
            onClick={() =>
              void askConfirm(friend ? `Fjern ${p.name}? Linket holder op med at virke.` : `Fjern ${p.name} fra husstanden?`).then(
                (ok): unknown => ok && onDelete(),
              )
            }
          >
            <Icon name="trash" size={18} /> {friend ? 'Fjern' : 'Fjern person'}
          </button>
        )}
      </div>
    </Sheet>
  )
}

/** Vælg relation og hvem i husstanden den gælder, så der står "Kenneths mor" og ikke bare "mor" */
/** De mest brugte relationer. Resten vises under "Flere…" */
const COMMON_RELATIONS = ['mor', 'far', 'søster', 'bror', 'mormor', 'morfar', 'farmor', 'farfar', 'kæreste', 'ven', 'veninde', 'nabo', 'kollega', 'anden']

function RelationField({ p, set }: { p: Person; set: (patch: Partial<Person>) => void }) {
  const household = useData((d) => d.settings.people)
  const r = p.relation
  const label = relationLabel(p, household)
  const [allRelations, setAllRelations] = useState(false)
  return (
    <>
      <div>
        <span className="fact-label">Relation</span>
        <div className="chip-row relation-chips">
          {(allRelations ? RELATIONS.flatMap((g) => g.items) : COMMON_RELATIONS.concat(r?.type && !COMMON_RELATIONS.includes(r.type) ? [r.type] : [])).map((t) => {
            const on = r?.type === t
            return (
              <button key={t} className={`chip small${on ? ' on' : ''}`} aria-pressed={on} onClick={() => set({ relation: on ? undefined : { type: t, of: r?.of } })}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            )
          })}
          <button className="chip small ghost-chip" onClick={() => setAllRelations((x) => !x)}>
            {allRelations ? 'Færre' : 'Flere…'}
          </button>
        </div>
      </div>
      {r?.type && r.type !== 'anden' && !!household?.length && (
        <div>
          <span className="fact-label">Til hvem i husstanden</span>
          <div className="chip-row">
            {household.map((h) => {
              const on = !!r.of?.includes(h.id)
              return (
                <button
                  key={h.id}
                  className={`chip small${on ? ' on' : ''}`}
                  aria-pressed={on}
                  onClick={() => set({ relation: { type: r.type, of: on ? r.of!.filter((x) => x !== h.id) : [...(r.of ?? []), h.id] } })}
                >
                  {h.name}
                </button>
              )
            })}
          </div>
          {label && <p className="hint">Vises som "{label}", så det giver mening for alle i husstanden.</p>}
        </div>
      )}
    </>
  )
}

/** Madpakke: kun de dage, personen har madpakke med. Ingen dage = madordning, kantine eller hjemme */
function Lunchbox({ p, set }: { p: Person; set: (patch: Partial<Person>) => void }) {
  const days = p.lunchbox ?? []
  const today = new Date().toISOString().slice(0, 10)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  // Gamle ferier ryddes væk, når personen gemmes næste gang
  const off = (p.lunchOff ?? []).filter((o) => (o.to || o.from) >= today)
  const add = () => {
    if (!from) return
    set({ lunchOff: [...off, { from, to: to && to >= from ? to : from }].sort((a, b) => a.from.localeCompare(b.from)) })
    setFrom('')
    setTo('')
  }
  return (
    <section className="person-card">
      <h3>Frokost hjemmefra</h3>
      <p className="hint">Madpakke eller hjemmearbejde. Varerne kommer med på indkøbslisten. Helligdage springes over af sig selv.</p>
      <div className="day-chips">
        {LUNCH_DAYS.map(([d, l]) => (
          <button key={d} className={`chip${days.includes(d) ? ' on' : ''}`} onClick={() => set({ lunchbox: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort() })}>
            {l}
          </button>
        ))}
      </div>
      {days.length > 0 && (
        <>
          <p className="group-title">Ferie og fridage</p>
          {off.length > 0 && (
            <div className="chip-row">
              {off.map((o) => (
                <button
                  key={o.from + o.to}
                  className="chip active-filter"
                  aria-label={`Fjern ferie ${offLabel(o)}`}
                  onClick={() => set({ lunchOff: off.filter((x) => x !== o) })}
                >
                  {offLabel(o)} <Icon name="close" size={12} />
                </button>
              ))}
            </div>
          )}
          <div className="lunch-off">
            <DateField min={today} value={from} onChange={(v) => { setFrom(v); if (to && to < v) setTo('') }} placeholder="Første fridag" />
            <DateField min={from || today} value={to} onChange={setTo} placeholder="Sidste fridag (valgfri)" clearable />
          </div>
          <button className="btn secondary" disabled={!from} onClick={add}>
            <Icon name="plus" size={16} /> Tilføj ferie
          </button>
        </>
      )}
    </section>
  )
}

const MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']
const shortDate = (k: string) => `${Number(k.slice(8, 10))}. ${MONTHS[Number(k.slice(5, 7)) - 1]}`
const offLabel = (o: { from: string; to: string }) => (o.to && o.to !== o.from ? `${shortDate(o.from)} – ${shortDate(o.to)}` : shortDate(o.from))
