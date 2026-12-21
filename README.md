# Hapzer – husstandens madplan

En gratis web-app (PWA) til madplan, opskrifter og indkøbsliste. Den kan installeres på telefonen direkte fra browseren, så der er ingen App Store eller Google Play.

**Åbn appen:** https://kennethhojgard.github.io/hapzer/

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

## Køreplan
1. ✅ Opskrifter, madplan og indkøbsliste
1. ✅ Fælles data for husstanden (Supabase, gratis niveau)
2. Google Kalender og notifikationer (web push)
3. Tilbudsaviser (Salling Group API, Tjek)
4. Variation, køkkener og sundhed

## Udvikling
```bash
npm install
npm run dev      # lokal udvikling
npm run build    # produktionsbuild i dist/
```
Hver push til `main` bygges og udgives automatisk på GitHub Pages via `.github/workflows/deploy.yml`.

Teknik: Vite, React, TypeScript, vite-plugin-pwa og Supabase.
