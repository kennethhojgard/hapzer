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

Data gemmes lokalt på enheden (localStorage) indtil fælles synkronisering kommer.

## Køreplan
1. ✅ Opskrifter, madplan og indkøbsliste
2. Google Kalender og notifikationer (web push)
3. Tilbudsaviser (Salling Group API, Tjek)
4. Variation, køkkener og sundhed
5. Fælles data for husstanden (Supabase, gratis niveau)

## Udvikling
```bash
npm install
npm run dev      # lokal udvikling
npm run build    # produktionsbuild i dist/
```
Hver push til `main` bygges og udgives automatisk på GitHub Pages via `.github/workflows/deploy.yml`.

Teknik: Vite, React, TypeScript og vite-plugin-pwa.
