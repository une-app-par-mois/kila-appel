# 095 — Écrans Confidentialité, Conditions d'utilisation, Mentions légales

Statut : à faire · Jalon : 6 · Zone sensible : **oui** (lien vers le navigateur, décision datée du porteur au titre d'ABS-01 ; nouveau contrôle statique ; plan validé par le porteur) · Trivial : non

Dépend de : 093 (maquette validée), 094 (textes) · Lot : J6-2 · Fichiers touchés : `src/app/legal/[doc].tsx`, `src/ui/LegalText.tsx`, `src/data/openLink.ts` (seul appel à `Linking.openURL`), `src/app/(tabs)/parametres.tsx`, `src/config/libelles/commun.ts`, `src/appTests/legalPages.test.tsx`, `src/staticChecksLinks.test.ts`, `.maestro/pages-legales.yaml`, cette fiche — 9 fichiers.

Créé à la séance de découpage du jalon 6 (2026-12-03). Réponse du porteur Q3 (b).

## Contexte

Paramètres › À propos n'a que « Licences ». EX-40, EX-41 et EX-43 demandent trois pages lisibles hors ligne. Décision datée du porteur du 2026-12-03 (Q3 b, ABS-01) : chaque page a un lien cliquable vers sa version en ligne ; il ouvre le navigateur du téléphone par un intent, l'appli n'émet elle-même aucune requête, la permission INTERNET reste absente et l'audit SEC-02 doit toujours passer.

## À lire

- `docs/PRD.md` — EX-40, EX-41, EX-43 (093)
- Maquette validée au 093 : `parametres`, gabarit de page légale
- `docs/SECURITE.md` — SEC-01, SEC-02 ; `src/staticChecks.test.ts` ; `scripts/audit-apk.js` (`<queries>`)
- `src/app/licences/index.tsx` (écran voisin), `src/ui/Screen.tsx`

## Ce qui change

- Quatre lignes dans « À propos » : Confidentialité, Conditions d'utilisation, Mentions légales, Licences (maquette du 093).
- Un écran par document (`/legal/privacy`, `/legal/terms`, `/legal/notice`), texte de `src/config/legal/` rendu en `Text` (aucune WebView, aucun HTML), date de version, lien « Lire la version en ligne » en bas.
- `openLink.ts` : seule fonction qui appelle `Linking.openURL`, avec l'adresse de `site.ts` suivie du chemin du document ; aucun `canOpenURL` (il exigerait une déclaration `<queries>` de plus) ; échec rendu par un message sans l'adresse dans le journal (ABS-04 n'est pas en jeu, mais aucun texte libre).
- Nouveau contrôle statique (renforcement, aucun contrôle existant affaibli) : `Linking` importé seulement par `openLink.ts`, `openURL` appelé seulement avec une adresse de `site.ts`.

## Critères d'acceptation

- [ ] Les trois pages s'ouvrent depuis Paramètres et se lisent sans réseau (EX-40, EX-41, EX-43).
- [ ] Grande taille de texte : aucun mot coupé ; TalkBack lit les titres de section comme titres (NF-05, NF-06).
- [ ] Le lien ouvre le navigateur par `Linking.openURL` seulement, depuis `openLink.ts` seulement (ABS-01, décision du porteur du 2026-12-03).
- [ ] Audit SEC-02 du binaire inchangé : INTERNET absente, aucune `<queries>` nouvelle.
- [ ] `src/staticChecks.test.ts` inchangé, toujours vert.

## Tests attendus

- Jest `legalPages.test.tsx`, vus en échec d'abord : quatre lignes dans l'ordre ; chaque page affiche titre, date et premières sections ; appui sur le lien → `Linking.openURL` appelé une fois avec l'adresse attendue (simulé) ; échec de `openURL` → message, rien d'autre.
- `staticChecksLinks.test.ts` : chaque refus vu en échec sur un exemple (import de `Linking` ailleurs, `openURL` avec une chaîne littérale).
- Maestro `pages-legales.yaml` : ouvrir les trois pages, défiler jusqu'au lien (sans l'ouvrir).
- À la main sur l'A55 : le lien ouvre le navigateur ; mode avion : page lisible, navigateur en erreur sans effet sur l'appli.

## Hors périmètre

- Les textes (094), le site (096), l'écran Licences (097).

## Questions prévues

- Plan de zone sensible à valider par le porteur à la séance de lancement du lot J6-2.

## Décisions

| Question | Options | Choix | Raison | État |
| --- | --- | --- | --- | --- |

## Questions pour le porteur

## À reporter

- CHANGELOG (Ajouté) : « Paramètres : pages Confidentialité, Conditions d'utilisation et Mentions légales, lisibles hors ligne, avec un lien vers leur version en ligne (095). »
- Architecture : `src/data/openLink.ts`, seul accès à `Linking`.
- SECURITE : SEC-01, vérification complétée par `staticChecksLinks.test.ts`.

## Actions du porteur hors du dépôt

- Valider le plan (zone sensible) ; sur l'A55, ouvrir le lien et lire les pages en mode avion.

## Résultats
