# Hapzer – husstandens madplan

En gratis web-app (PWA) til madplan, opskrifter og indkøbsliste. Den kan installeres på telefonen direkte fra browseren, så der er ingen App Store eller Google Play.

**Åbn appen:** https://kennethhojgard.github.io/hapzer/  
**Om Hapzer (uden login):** https://kennethhojgard.github.io/hapzer/om.html

## Installér på telefonen
- **iPhone (Safari):** Del-knappen → *Føj til hjemmeskærm*
- **Android (Chrome):** Menuen ⋮ → *Installér app*

## Det kan version 0.1
- **Kalender:** ugeplan for aftensmad, “Foreslå retter” fylder tomme dage med variation (undgår gentagelser og samme køkken to dage i træk), og noter som “Rester” eller “Ude at spise”.
- **Opskrifter:** opret, rediger, favoritter og skalering til antal personer. Der følger 12 eksempelopskrifter med.
- **Indkøb:** samler ugens ingredienser, lægger mængder sammen (fx 500 g + 1 kg) og sorterer efter butikkens afdelinger. Manuelle varer, afkrydsning og kopiering af listen.
- **Søg:** på ret, køkken, mærke eller ingrediens, med filtre for tid og type.
- **Profil:** husstandens navn, antal personer, medlemmer og sikkerhedskopi.

## Fælles husstand (version 0.2)
Log ind med e-mail og adgangskode, opret en husstand og del den 6-tegns kode med resten af familien. Madplan, opskrifter, indkøbsliste og indstillinger synkroniseres live via Supabase (gratis niveau). Alt gemmes også lokalt, så appen virker uden net og sender ændringer, når forbindelsen er tilbage. Man kan stadig vælge *Brug kun på denne telefon*.

### Opsætning af Supabase
1. Opret et gratis projekt på supabase.com.
2. Kør `supabase/schema.sql` i *SQL Editor*.
3. Under *Authentication → URL Configuration*: sæt *Site URL* til `https://kennethhojgard.github.io/hapzer/`.
4. Sæt projektets URL og *publishable key* i `src/sync/client.ts` (eller som repo-variablerne `SUPABASE_URL` og `SUPABASE_KEY`). Nøglen er offentlig og beskyttes af Row Level Security. Brug aldrig *secret key* / *service_role* i appen.

Uden disse værdier kører appen som før, kun lokalt.

## Google Kalender og notifikationer (version 0.3)
- **Google Kalender:** hver person forbinder sin egen Google-konto under *Profil*. Madplanen lægges som begivenheder (🍽) kl. 17.30, og aftenen før en ret med kød eller fisk kommer en begivenhed "🧊 Tag op af fryseren" med påmindelse. Kalenderen opdateres automatisk, når madplanen ændres, eller med knappen *Læg ugen i Google Kalender*. Appen læser også de valgte kalendere og viser travle aftener (optaget mellem 15 og 20) i madplanen. Det kører helt i browseren med Google Identity Services, så der er ingen server og ingen hemmeligheder.
- **Push-notifikationer:** "Tag op af fryseren" aftenen før og "I aften: …" om eftermiddagen. Sendes af Supabase Edge Function `push-reminders`, som pg_cron kalder hvert 10. minut. På iPhone skal appen ligge på hjemmeskærmen.

Travle dage kan bruges af andre dele af appen med `getBusyDays()` fra `src/google/calendar.ts`.

### Opsætning af Google Kalender
1. Opret et projekt på [console.cloud.google.com](https://console.cloud.google.com/).
2. *APIs & Services → Library*: slå **Google Calendar API** til.
3. *Google Auth Platform*: appnavn "Hapzer", målgruppe *External*. Under *Audience → Test users* tilføjes husstandens Google-konti.
4. *Clients → Create client → Web application*. Under *Authorized JavaScript origins* tilføjes `https://kennethhojgard.github.io` (og `http://localhost:5173` til udvikling).
5. Sæt Client ID som repo-variablen `GOOGLE_CLIENT_ID` (*Settings → Secrets and variables → Actions → Variables*) eller i `FALLBACK_CLIENT_ID` i `src/google/calendar.ts`. Client ID er offentligt.

### Opsætning af notifikationer
1. Supabase → *Edge Functions → Deploy a new function → Via Editor*. Navn `push-reminders`, indsæt `supabase/functions/push-reminders/index.ts`, og deploy. Slå *Verify JWT* fra under funktionens indstillinger.
2. Kør `supabase/003_push.sql` i *SQL Editor*. Den opretter tabellerne og planlægger kørslen hvert 10. minut.

Nøglerne til web push (VAPID) laves automatisk første gang og gemmes i tabellen `app_secrets`, som kun funktionen kan læse.

## Tilbud (version 0.4)
Under **Søg → Ugens tilbud**:
- **Egne tilbud:** tast et tilbud ind fra ugens avis (vare, pris, mængde, butik). Hele husstanden ser det, madplanen foreslår retter med varen og regner budgettet med tilbudsprisen, og indkøbslisten viser "Tilbud i Netto: 70 kr./kg".
- **Retter der er billige denne uge:** opskrifter hvor tilbuddene sparer mest.
- **Madspild nær jer:** nedsatte varer med kort holdbarhed fra Netto, Føtex og Bilka via Salling Groups officielle Anti Food Waste API. Kræver login i en husstand.

Ugeaviserne hentes ikke automatisk: Tjek/eTilbudsavis forbyder andre apps at bruge deres API, og Salling Group har ikke et API for ugeaviser.

### Opsætning af madspild
1. Opret en gratis konto på [developer.sallinggroup.com](https://developer.sallinggroup.com), lav et projekt, giv det adgang til *Anti Food Waste*, og kopiér projektets bearer token.
2. Supabase → *Edge Functions → Secrets*: tilføj `SALLING_API_KEY` med tokenet.
3. Supabase → *Edge Functions → Deploy a new function → Via Editor*. Navn `food-waste`, indsæt `supabase/functions/food-waste/index.ts`, og deploy. Lad *Verify JWT* være slået til.

## Køreplan
1. ✅ Opskrifter, madplan og indkøbsliste
1. ✅ Fælles data for husstanden (Supabase, gratis niveau)
2. ✅ Google Kalender og notifikationer (web push)
3. ✅ Tilbud: egne tilbud og madspild (Salling Group)
4. Variation, køkkener og sundhed

## Udvikling
```bash
npm install
npm run dev      # lokal udvikling
npm run build    # produktionsbuild i dist/
```
Hver push til `main` bygges og udgives automatisk på GitHub Pages via `.github/workflows/deploy.yml`.

Teknik: Vite, React, TypeScript, vite-plugin-pwa og Supabase.

## Adresser og login

- Appen flytter til https://app.hapzer.dk (Cloudflare Worker `hapzer-app`, `wrangler.app.jsonc`, lagt op af `.github/workflows/deploy-app.yml` med hemmeligheden `CLOUDFLARE_API_TOKEN`). Den gamle adresse på GitHub Pages virker imens. `MOVED` i `src/move.ts` slår flytteskærmen til på den gamle adresse.
- Log ind med Google (`src/google/login.ts`) kræver i Google Cloud: *Authorized JavaScript origin* `https://app.hapzer.dk` og *Authorized redirect URIs* `https://app.hapzer.dk/google-login.html` og `https://app.hapzer.dk/google-callback.html` (kalenderen i Android-appen). I Supabase: *Authentication → Sign In / Providers → Google* slået til med samme Client ID.
