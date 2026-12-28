import { isLeftoverDish } from '../lib/leftovers'
import { useRef, useState } from 'react'
import { askConfirm, showAlert } from '../components/Dialog'
import { useData, useRecipes, updateSettings, exportData, importData, resetData } from '../store'
import { Icon } from '../components/Icon'
import { AccountPanel } from '../components/AccountPanel'
import { HouseholdPanel } from '../components/HouseholdPanel'
import { ThemePanel } from '../components/ThemePanel'
import { PlanPrefsPanel } from '../components/PlanPrefsPanel'
import { GooglePanel } from '../components/GooglePanel'
import { BellButton, NotificationsLink, NotificationsSheet } from '../components/Notifications'
import { TopBanner } from '../components/TopBanner'
import { Divider } from '../components/Divider'
import { Sheet } from '../components/Sheet'
import { useSync } from '../sync/sync'
import { FriendsPanel, PeoplePanel } from '../components/PeoplePanel'
import { EquipmentPanel } from '../components/EquipmentPanel'
import { FavoritesPanel } from '../components/FavoritesPanel'


export function Profil({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const settings = useData((d) => d.settings)
  const recipeCount = useRecipes().filter((r) => !isLeftoverDish(r)).length
  const plannedCount = useData((d) => Object.keys(d.plan).length)
  const [member, setMember] = useState('')
  const [open, setOpen] = useState(() => location.hash === '#profil/indstillinger')
  const [bell, setBell] = useState(() => location.hash === '#profil/notifikationer')
  const [tab, setTab] = useState<'hjem' | 'koekken' | 'madplan'>(
    location.hash === '#profil/koekken' ? 'koekken' : location.hash === '#profil/madplan' ? 'madplan' : 'hjem',
  )
  const shared = useSync().phase === 'ready'
  const fileRef = useRef<HTMLInputElement>(null)

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `hapzer-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const upload = async (f: File) => {
    try {
      importData(await f.text())
      showAlert('Data er indlæst.')
    } catch {
      showAlert('Filen kunne ikke læses.')
    }
  }

  return (
    <section className="view">
      <TopBanner
        image="profil"
        eyebrow="Husstanden"
        title={settings.householdName}
        subtitle={`${recipeCount} opskrifter · ${plannedCount} planlagte dage`}
        actions={
          <>
            <BellButton onClick={() => setBell(true)} />
            <button className="banner-btn primary" onClick={() => setOpen(true)} aria-label="Indstillinger">
              <Icon name="settings" />
            </button>
          </>
        }
      />

      <div className="segmented">
        <button className={tab === 'hjem' ? 'on' : ''} onClick={() => setTab('hjem')}>
          Hjem
        </button>
        <button className={tab === 'koekken' ? 'on' : ''} onClick={() => setTab('koekken')}>
          Mit køkken
        </button>
        <button className={tab === 'madplan' ? 'on' : ''} onClick={() => setTab('madplan')}>
          Madplan
        </button>
      </div>

      {/* Fanen hedder Hjem og har Favoritretter som modul (Kenneth 27/12) */}
      {tab === 'hjem' && (
        <>
          <PeoplePanel />
          <FavoritesPanel onOpenRecipe={onOpenRecipe} />
          <FriendsPanel />
        </>
      )}
      {tab === 'koekken' && <EquipmentPanel />}
      {tab === 'madplan' && <PlanPrefsPanel />}

      <p className="subtle center">Hapzer · version 0.4</p>
      {bell && <NotificationsSheet onClose={() => setBell(false)} />}
      {open && (
        <Sheet title="Indstillinger" onClose={() => setOpen(false)}>
          <div className="panel">
            <label>
              Husstandens navn
              <input className="input" value={settings.householdName} onChange={(e) => updateSettings({ householdName: e.target.value })} />
            </label>
            {settings.people?.length ? null : (
              <div className="field-row">
                <span>Antal personer som standard</span>
                <div className="stepper">
                  <button onClick={() => updateSettings({ defaultServings: Math.max(1, settings.defaultServings - 1) })} aria-label="Færre">
                    −
                  </button>
                  <span>{settings.defaultServings}</span>
                  <button onClick={() => updateSettings({ defaultServings: settings.defaultServings + 1 })} aria-label="Flere">
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          <ThemePanel />
          <HouseholdPanel />
          {!shared && (
            <div className="panel">
              <h3>Medlemmer</h3>
              <div className="chip-row">
                {settings.members.map((m) => (
                  <span key={m} className="chip">
                    {m}
                    <button className="chip-x" onClick={() => updateSettings({ members: settings.members.filter((x) => x !== m) })} aria-label={`Fjern ${m}`}>
                      ×
                    </button>
                  </span>
                ))}
                {!settings.members.length && <span className="subtle">Ingen medlemmer tilføjet endnu.</span>}
              </div>
              <form
                className="add-row"
                onSubmit={(e) => {
                  e.preventDefault()
                  const m = member.trim()
                  if (m && !settings.members.includes(m)) updateSettings({ members: [...settings.members, m] })
                  setMember('')
                }}
              >
                <input className="input" placeholder="Navn" value={member} onChange={(e) => setMember(e.target.value)} />
                <button className="btn primary icon-only" aria-label="Tilføj medlem">
                  <Icon name="plus" />
                </button>
              </form>
            </div>
          )}

          <Divider title="Kalender og beskeder" />
          <GooglePanel />
          <NotificationsLink text="Beskeder og påmindelser" />
          <Divider title="Data og konto" />
          <div className="panel">
            <h3>Data</h3>
            <p className="subtle">
              {shared
                ? 'Data gemmes i skyen og deles med husstanden. Du kan stadig tage en kopi som fil.'
                : 'Data gemmes kun på denne enhed. Tag en sikkerhedskopi, hvis du skifter telefon.'}
            </p>
            <div className="action-row">
              <button className="btn secondary" onClick={download}>
                Gem sikkerhedskopi
              </button>
              <button className="btn secondary" onClick={() => fileRef.current?.click()}>
                Indlæs kopi
              </button>
              <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </div>
            <button
              className="text-btn danger"
              onClick={() =>
                void askConfirm(
                  shared
                    ? 'Slet alle data for HELE husstanden og start forfra med eksempelopskrifterne?'
                    : 'Slet alle data og start forfra med eksempelopskrifterne?',
                ).then((ok): unknown => ok && resetData())
              }
            >
              Nulstil appen
            </button>
          </div>
          <AccountPanel />
        </Sheet>
      )}
    </section>
  )
}
