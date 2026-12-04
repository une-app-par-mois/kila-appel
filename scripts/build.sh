#!/usr/bin/env bash
# Construit l'AAB de version, signé par la clé d'envoi, dans dist/kila-<version>.aab (ticket 098).
# Usage : scripts/build.sh [tag] ; sans argument, le tag vient de GITHUB_REF_NAME (Q8).
# Variables exigées (SEC-14) : KILA_UPLOAD_STORE_FILE, KILA_UPLOAD_STORE_PASSWORD,
# KILA_UPLOAD_KEY_ALIAS, KILA_UPLOAD_KEY_PASSWORD. Aucune valeur n'est affichée ni écrite :
# jamais de `set -x`, les mots de passe passent par l'environnement (keytool -storepass:env).
set -euo pipefail

cd "$(dirname "$0")/.."

# Sortie de keytool en anglais : l'empreinte se lit « SHA256: », quelle que soit la langue du poste.
keytool() {
  command keytool -J-Duser.language=en -J-Duser.country=US "$@"
}

fail() {
  echo "::error::$1" >&2
  exit 1
}

# 1. Signature : les quatre variables et la clé, avant toute construction (SEC-14).
for name in KILA_UPLOAD_STORE_FILE KILA_UPLOAD_STORE_PASSWORD KILA_UPLOAD_KEY_ALIAS KILA_UPLOAD_KEY_PASSWORD; do
  [ -n "${!name:-}" ] || fail "SEC-14 : variable $name absente ; l'AAB n'est jamais signé par la clé de débogage."
done
[ -f "$KILA_UPLOAD_STORE_FILE" ] || fail "SEC-14 : fichier de la clé d'envoi introuvable (KILA_UPLOAD_STORE_FILE)."
KILA_UPLOAD_STORE_FILE="$(realpath "$KILA_UPLOAD_STORE_FILE")"
export KILA_UPLOAD_STORE_FILE

# Empreinte SHA-256 du certificat de la clé d'envoi ; échoue si le magasin ou l'alias est faux.
upload_sha256="$(keytool -list -v -keystore "$KILA_UPLOAD_STORE_FILE" \
  -storepass:env KILA_UPLOAD_STORE_PASSWORD -alias "$KILA_UPLOAD_KEY_ALIAS" 2>/dev/null |
  awk '/^[[:space:]]*SHA256:/ { print $2; exit }')" || true
[ -n "$upload_sha256" ] || fail "SEC-14 : clé d'envoi illisible (magasin, mot de passe ou alias)."

# 2. Version : app.json seule source ; versionCode tiré du tag, qui doit lui être égal (Q8).
version="$(node -p "require('./app.json').expo.version")"
KILA_VERSION_CODE="$(node scripts/version-code.js "${1:-${GITHUB_REF_NAME:-}}")" ||
  fail "Q8 : tag de version refusé (voir le message ci-dessus)."
export KILA_VERSION_CODE
echo "Version $version, versionCode $KILA_VERSION_CODE"

# 3. Projet natif régénéré, puis AAB de version (plugins/withReleaseSigning.js).
CI=1 npx expo prebuild --platform android --clean --no-install
(cd android && ./gradlew bundleRelease --no-daemon)
aab=android/app/build/outputs/bundle/release/app-release.aab
[ -f "$aab" ] || fail "AAB introuvable : $aab"

# 4. Audit du binaire : permissions, INTERNET absente, manifeste (SEC-02).
node scripts/audit-apk.js "$aab"

mkdir -p dist
out="dist/kila-$version.aab"
cp "$aab" "$out"

# 5. Signature vérifiée : intègre, et par la clé d'envoi, jamais par la clé de débogage (SEC-14).
# Sans -strict : une clé d'envoi est toujours auto-signée, ce que -strict refuse.
verify="$(jarsigner -J-Duser.language=en -verify "$out")" || fail "SEC-14 : signature de $out invalide."
grep -qx "jar verified." <<<"$verify" || fail "SEC-14 : $out n'est pas signé."
certs="$(keytool -printcert -jarfile "$out")"
if grep -q "CN=Android Debug" <<<"$certs"; then
  fail "SEC-14 : $out est signé par une clé de débogage."
fi
signer_sha256="$(awk '/^[[:space:]]*SHA256:/ { print $2; exit }' <<<"$certs")"
[ "$signer_sha256" = "$upload_sha256" ] || fail "SEC-14 : $out n'est pas signé par la clé d'envoi."

sha256sum "$out"
echo "AAB signé par la clé d'envoi : $out"
