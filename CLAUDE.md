# Hapzer

Før du laver eller ændrer noget, man kan se i appen, så læs:

- `design/README.md`: sprog, farver, skrift, afstand og ikoner
- `design/UI-BIBLIOTEK.md`: alle elementer (knapper, navigation, kort, chips, dividere) med regler for, hvornår hvert bruges

Byg nye skærme af de elementer, der findes. Mangler der et, så tilføj det i `design/bibliotek.tsx`, og kør `node design/byg.mjs`, som også tjekker, at tekst ikke løber ud over knapper. `design/UI-BIBLIOTEK.md` laves af den kommando og rettes ikke i hånden.

Elementer mærket "Forslag" er ikke godkendt af Kenneth og må ikke bruges i appen endnu.

## Vis ændringen i udkastet, før Kenneth merger

Når en PR ændrer noget, man kan se i appen, så læg den i "Hapzers app (udkast)" på claude.ai, og giv Kenneth linket sammen med PR'en. Så kan han klikke rundt i ændringen, før han merger. Trinnene står i `udkast/README.md`.
