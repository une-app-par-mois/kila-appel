# 099b — Empreinte de la clé d'envoi dans `config/upload-cert-sha256.txt`

Statut : à faire (attend l'empreinte du porteur) · Jalon : 6 · Zone sensible : **oui** (SEC-15, signature) · Trivial : oui

Dépend de : 099 (fusionné, PR #256) et de l'empreinte donnée par le porteur · Lot : avant le tag `v2.0.0` · Fichiers touchés : `config/upload-cert-sha256.txt`, cette fiche — 2 fichiers

Créé à l'intégration du lot J6-2 (2026-12-04), réponse du porteur : fusionner le 099 avec le marqueur `A_REMPLIR` et remplir l'empreinte avant le tag `v2.0.0`.

## But

Remplacer le marqueur `A_REMPLIR` par l'empreinte SHA-256 du certificat de la clé d'importation de `com.jitavision.presence`, lue par le porteur dans la Play Console (Intégrité de l'appli › Signature de l'appli › Certificat de la clé d'importation). C'est une donnée publique, pas un secret.

## Critères d'acceptation

- [ ] `config/upload-cert-sha256.txt` contient une seule empreinte au format de `keytool` (`AB:CD:…`, 32 octets), celle donnée par le porteur.
- [ ] `node scripts/upload-cert.js --check-file` réussit ; `./scripts/test.sh` passe.
- [ ] Le porteur compare cette empreinte à celle du keystore téléchargé depuis EAS (`keytool -list -v`) avant le tag.

## Tests attendus

Les tests du 099 (`scripts/upload-cert.test.js`) acceptent déjà une empreinte valide dans le fichier du dépôt : aucun test nouveau.

## Actions du porteur hors du dépôt

- Donner l'empreinte de la Console.
- Vérifier qu'elle est identique à celle du keystore EAS.

## Résultats
