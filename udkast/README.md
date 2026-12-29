# Udkastet af appen

"Hapzers app (udkast)" er appen med eksempeldata, som Kenneth kan klikke rundt i, før han merger:
https://claude.ai/artifact/9m7fB8tmof8qkLvoVyrf7Z (slug `46f1f03b-cd93-49f8-8bd7-3b843779a47c`)

Øverst (i venstre side på en computer) vælger man udgave: "Appen nu" (main) eller en PR, der venter. Hver udgave ligger i sin egen mappe, `v/nu/` og `v/pr-<nummer>/`, så trådene ikke overskriver hinanden.

## Læg din PR i udkastet

Gør det, når PR'en er oprettet, og igen, når du har ændret noget synligt i den.

1. Hent `udgaver.json` fra udkastet (`read_file` med slug og `paths: ["udgaver.json"]`), og notér versionen (`get_artifact`).
2. Kør `npm ci`, hvis `node_modules` mangler, og derefter:

   ```bash
   node udkast/byg.mjs --udgaver <den hentede fil> --pr 412 \
     --titel "Nyt filter i Opskrifter" \
     --kig "Tryk på filterknappen i Opskrifter. Der er kommet et nyt valg øverst." \
     --start "#opskrifter"
   ```

   `--titel` og `--kig` er til Kenneth: kort dansk uden fagord. `--start` er den side, ændringen kan ses på: `#kalender`, `#opskrifter`, `#indkob`, `#budget`, `#profil` eller `#opskrift/<id>`.
3. Udgiv filerne, scriptet skriver til sidst, med `publish_files`: slug, `base_version` fra trin 1, `files` og `remove`. Siger den, at versionen er ændret imens, så begynd forfra ved trin 1.
4. Giv Kenneth linket med `#pr-<nummer>` til sidst, så hans PR er valgt.

"Appen nu" bygges om hver gang, og PR'er, der er merget eller lukket, ryger ud af sig selv. Er din PR merget, og er der ikke andre på vej, så kør scriptet uden `--pr`, så "Appen nu" passer.

## Godt at vide

- Appens egen kode er uændret. `start.js` lægger en opdigtet familie ind og gemmer kun i hukommelsen, og `byg.mjs` bygger uden Supabase, så udkastet ikke kan nå husstandens rigtige data. Brug aldrig rigtige navne i eksempeldata.
- Kan ikke prøves her: login, fælles husstand, Google Kalender, notifikationer, scanning af kvitteringer og det, der kun findes i Android-appen. Ændrer din PR det, så vis skærmbilleder i stedet.
- Skal ændringen bruge bestemte data for at kunne ses, så tilføj dem i `start.js`.
- Billeder ligger i pakker i `faelles/`. Nye og ændrede billeder kommer med af sig selv i `billeder.json`. Er der over 80 nye, skriver scriptet det: kør da `node scripts/fetch-offers.mjs` og byg med `--billeder` sammen med `--udgaver`, og udgiv alle filerne.
