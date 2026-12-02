# ADR-003 — Schéma complet de la v1 dès la migration 1

Statut : accepté le 2026-11-26

## Contexte

L'ancienne version a enchaîné 8 migrations avant sa publication, dont 3 sur les créneaux et les groupes.

## Décision

Le schéma couvre F-01 à F-14 dès la migration 1 (créneaux ponctuels, plusieurs groupes, états de séance, brouillon, alertes traitées), même si les écrans arrivent plus tard. Avant la publication, la migration 1 peut être corrigée ; après, jamais. Exceptions datées : décision du porteur du 2026-11-28, migration 2 pour le ticket 043 ; décision du porteur du 2026-11-30 (Q2 du découpage du jalon 4, plan validé à la séance de lancement du lot J4-1), migration 3 pour le ticket 053 (deux déclencheurs sur `sessions`, aucune table ni colonne). Dans les deux cas, les sauvegardes antérieures sont migrées à la vérification ; le garde-fou de version de `src/data/slotsScheduleFrom.test.ts` cite chaque exception. Pas de migration 4 (décision du porteur du 2026-11-30, séance de lancement du lot J4-3) : `group_count` d'une séance enregistrée n'est pas protégé par un déclencheur ; le garde-fou statique « seul `src/data/sessionRecord.ts` écrit `group_count` » (`src/staticChecksSessions.test.ts`, ticket 054a) en tient lieu.

## Options écartées

Tables ajoutées jalon par jalon (chemin de l'ancienne version).

## Conséquences

Le jalon 1 contient des tables encore inutilisées. Décision du porteur du 2026-11-26.
