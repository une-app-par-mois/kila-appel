# 095 — Écrans Confidentialité, Conditions d'utilisation, Mentions légales

Statut : en revue (Q-095-1 répondue le 2026-12-04 ; corrections de la revue de sécurité appliquées) · Jalon : 6 · Zone sensible : **oui** (lien vers le navigateur, décision datée du porteur au titre d'ABS-01 ; nouveau contrôle statique ; plan validé par le porteur) · Trivial : non

Dépend de : 093 (maquette validée), 094 (textes) · Lot : J6-2 · Fichiers touchés : `src/app/legal/[doc].tsx`, `src/ui/LegalText.tsx`, `src/data/openLink.ts` (seul appel à `Linking.openURL` pour une page web ; urgence.tsx garde `tel:`), `src/app/(tabs)/parametres.tsx`, `src/config/libelles/commun.ts`, `src/appTests/legalPages.test.tsx`, `src/staticChecksLinks.test.ts`, `src/staticChecksExternalUrls.test.ts` (revue de sécurité, M1), `.maestro/pages-legales.yaml`, cette fiche — 10 fichiers.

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
- `openLink.ts` : `openOnlinePage(id)`, seul appel à `Linking.openURL` pour une page web (l'Urgence garde le sien, `tel:`), avec l'adresse de `site.ts` suivie du chemin du document ; aucun `canOpenURL` (il exigerait une déclaration `<queries>` de plus) ; échec rendu par un message sans l'adresse dans le journal (ABS-04 n'est pas en jeu, mais aucun texte libre).
- Nouveau contrôle statique (renforcement, aucun contrôle existant affaibli, réponse du porteur Q1 a) : `Linking` dans une liste fermée de trois fichiers — `openLink.ts` (`Linking.openURL(pageUrl(id))`), `urgence.tsx` (`openURL` sur un gabarit `tel:`), `relance.tsx` (`openSettings()`) ; partout ailleurs refusés : import de `Linking`, `openURL` sur une chaîne ou une variable, `canOpenURL`, `sendIntent`, `expo-linking`, `obj['openURL']`.

## Critères d'acceptation

- [ ] Les trois pages s'ouvrent depuis Paramètres et se lisent sans réseau (EX-40, EX-41, EX-43).
- [ ] Grande taille de texte : aucun mot coupé ; TalkBack lit les titres de section comme titres (NF-05, NF-06).
- [ ] Le lien ouvre le navigateur par `Linking.openURL(pageUrl(id))` seulement, depuis `openLink.ts` seulement (ABS-01, décision du porteur du 2026-12-03).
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
| Page « famille » dans l'appli (pré-analyse) | (a) aucune page ; (b) une quatrième page | (a) : `/legal/family` affiche `labels.errors.NOT_FOUND`, comme un paramètre inconnu (modèle de `licences/[index].tsx`) ; paramètres lus par une `Map` (`constructor` introuvable aussi) | CONFORMITE l.32 : le modèle se publie sur le site seulement | à relire |
| Échec d'ouverture du navigateur (pré-analyse) | (a) message sous le lien ; (b) boîte | (a) : message de la décision l.1976 en rouge sous le lien, lu par TalkBack (`accessibilityRole="alert"` et `accessibilityLiveRegion`, revue F2), effacé dès l'appui suivant, avant la réponse, et en quittant la page ; un appui est ignoré tant que le précédent attend (revue F6) ; journal `LINK_OPEN_FAILED` | Décision du 093 | à relire |
| Identifiant du document dans le journal | (a) position dans `LEGAL_PAGE_IDS` (`pageId` : 0, 1, 2) ; (b) chaîne `privacy` ; (c) code par document | (a) | `log.ts` n'accepte que des nombres et des booléens sous une clé `…Id` ; ni chaîne ni adresse | à relire |
| Adresse affichée, puces, rôles (pré-analyse) | — | Adresse de `pageUrl` sans `https://`, en Plex Mono 14 juste sous le lien, hors de l'élément `link` pour que TalkBack la lise seule (revue F1 et contradicteur : changée après contradiction ; rendu inchangé) ; puce « •  » devant chaque élément de liste ; titres de section par `Section` (`accessibilityRole="header"`) ; lien `accessibilityRole="link"`, lu « Lire la version en ligne, s'ouvre dans le navigateur » (maquette) | Maquette du 093 ; l'adresse se note aussi au lecteur d'écran | changée après contradiction |
| Titre de l'écran de confidentialité | (a) « Confidentialité », comme la maquette et la ligne de Paramètres ; (b) « Politique de confidentialité », titre du document du 094 | (a) : le titre de l'écran vient de `labels.settings`, le titre du document n'est pas répété | La maquette fait foi ; même mot entre la ligne et l'écran | à relire |
| Mentions légales : phrase sur l'hébergeur (Q2 a) | — | Le document est rendu en entier, phrase OVH comprise ; `types.ts` inchangé | Réponse du porteur Q2 (a) | à relire |
| Parcours Maestro et `config.yaml` | (a) laisser `flowsOrder` inchangé (hors liste des fichiers) ; (b) l'ajouter | (a) : `flows: '*'` prend le parcours | Limite de fichiers du ticket ; l'ajout à `flowsOrder` est dans « À reporter » (contradicteur) | à relire |

## Questions pour le porteur

**Q-095-1 — Tests qui importent `Linking`** : **décidée par le porteur le 2026-12-04, option (a)**. Dans un test, l'import de `Linking` est permis si sa seule utilisation est `jest.spyOn(Linking, 'openURL' | 'openSettings')` (deux arguments) ; tout le reste reste refusé. Options écartées : (b) réécrire les tests existants avec `jest.mock('react-native', …)` ; (c) liste fermée de tests.

La limite signalée (adresse externe passée à expo-router) est traitée par `src/staticChecksExternalUrls.test.ts` (revue de sécurité, M1).

## À reporter

- CHANGELOG (Ajouté) : « Paramètres : pages Confidentialité, Conditions d'utilisation et Mentions légales, lisibles hors ligne, avec un lien vers leur version en ligne (095). »
- Architecture : `src/data/openLink.ts`, seul accès à `Linking`.
- SECURITE : SEC-01, vérification complétée par `staticChecksLinks.test.ts`.
- Architecture (ligne exacte) : « `src/data/openLink.ts` : `openOnlinePage(id)`, seul accès à `Linking.openURL` pour une page web (`pageUrl` de `site.ts`) ; `Linking` limité à trois fichiers (openLink, urgence `tel:`, relance `openSettings()`), contrôlé par `src/staticChecksLinks.test.ts` (ticket 095). »
- `src/config/legal/familyNotice.ts` : son commentaire dit « affiché au 095 » ; c'est faux, le modèle n'est pas affiché dans l'appli (CONFORMITE l.32). À corriger sur un ticket (non modifié ici).
- `.maestro/config.yaml` : ajouter `pages-legales` à `flowsOrder` (contradicteur).
- `src/config/legal/site.ts` (fichier du 094, non modifié) : `pageUrl` devrait refuser un identifiant inconnu (revue F4) ; aujourd'hui `sitePaths[id]` inconnu donnerait `…undefined`, seul le typage l'empêche.
- SECURITE : SEC-01, vérification complétée aussi par `staticChecksExternalUrls.test.ts` (aucune adresse externe hors de `site.ts`, sauf trois exceptions nommées : `tel:` d'`urgence.tsx`, `FILE_SCHEME` d'`expoFiles.ts`, `file://` de la simulation `__fixtures__/expoModules.ts`).

## Actions du porteur hors du dépôt

- Valider le plan (zone sensible) ; sur l'A55, ouvrir le lien et lire les pages en mode avion.

## Résultats

- Tests vus en échec d'abord : `legalPages.test.tsx` (module `@/app/legal/[doc]` absent) ; `staticChecksLinks.test.ts` (« trois fichiers exactement » : `openLink.ts` absent ; puis deux faux positifs corrigés dans le contrôle : `r.openSettings` libellé, `jest.mock('expo-linking', fabrique)` non vu).
- `./scripts/test.sh` vert : 252 suites, 5 023 tests (premier commit).
- Corrections de la revue de sécurité et du contradicteur, tests vus en échec d'abord : F1 (adresse dans le lien), F2 (rôle `alert` absent), F6 (troisième appel pendant l'attente), M2 (`IntentAndroid`, `LinkingManager` : 3 cas), F3 (4 formes de redéclaration), M1 (29 cas, contrôle d'abord vide). F5 : les trois cas étaient déjà refusés, ajoutés comme garde-fous. Ligne morte de `isReference` retirée. Après la fusion du groupe (096) : `src/config/legal/siteHtml.ts` ajouté à la liste nommée du contrôle (a) (génère les pages statiques du site, jamais importé par l'appli), avec un test qui vérifie qu'aucun fichier de l'appli ne l'importe (tests et `__fixtures__` seulement) ; l'exemple `siteHtml.ts` vu en échec d'abord. `./scripts/test.sh` vert : 253 suites, 5 061 tests.
- Non vérifié : parcours Maestro (aucun appareil lancé) ; TalkBack, grande taille de texte, mode avion et ouverture du navigateur sur l'A55 ; audit SEC-02 du binaire (aucune dépendance ni permission ajoutée, `canOpenURL` absent).
