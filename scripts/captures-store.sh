#!/usr/bin/env bash
# Captures de la fiche Google Play (ticket 101), sur un émulateur seulement.
#   ANDROID_SERIAL=emulator-<port> ./scripts/captures-store.sh <telephone|tablette> <fichier.apk>
# EFFACE LES DONNÉES DE L'APPLI SUR L'ÉMULATEUR : désinstallation, puis réinstallation de l'APK.
# Garde propre au script (décision du porteur du 2026-12-04) : numéro `emulator-*` et
# `ro.kernel.qemu` à 1, aucune option pour un appareil réel ; arrêt si l'appli est installée par
# un autre installateur que adb. Données : les sauvegardes fictives du calendrier (ticket 061) et
# des statistiques (ticket 023), jamais de vraies données. Captures sans alpha dans store/android/captures/.
# Téléphone : 1080x1920 (9:16) à 420 dpi, puis 411x914 à 160 dpi (taille de référence, ETAT.md).
# Tablette : 1440x2560 (9:16) à 320 dpi, puis taille et densité d'origine. Remis même en cas d'échec.
set -euo pipefail

cd "$(dirname "$0")/.."

readonly PACKAGE="com.jitavision.presence"
readonly FLOW=".maestro/captures/captures-store.yaml"
readonly BACKUPS=(kila-e2e-calendrier.db kila-e2e-statistiques.db)
readonly DOWNLOADS="/sdcard/Download"
readonly OUT="store/android/captures"

usage() {
  echo "Usage : ANDROID_SERIAL=emulator-<port> ./scripts/captures-store.sh <telephone|tablette> <fichier.apk>" >&2
  exit 2
}
[ "$#" -eq 2 ] || usage
mode="$1"
apk="$2"
case "$mode" in
  telephone) size=1080x1920 density=420 ;;
  tablette) size=1440x2560 density=320 ;;
  *) usage ;;
esac
[ -f "$apk" ] || { echo "::error::APK introuvable : $apk" >&2; exit 1; }

# Garde 1 : un émulateur désigné, jamais un choix implicite parmi les appareils branchés.
serial="${ANDROID_SERIAL:-}"
if [[ ! "$serial" =~ ^emulator-[0-9]+$ ]]; then
  echo "::error::ANDROID_SERIAL doit désigner un émulateur (emulator-<port>) : « $serial » refusé." >&2
  exit 1
fi
adb_() { adb -s "$serial" "$@"; }
qemu="$(adb_ shell getprop ro.kernel.qemu | tr -d '\r')"
if [ "$qemu" != "1" ]; then
  echo "::error::$serial n'est pas un émulateur (ro.kernel.qemu = « $qemu ») : refusé." >&2
  exit 1
fi

[ -d node_modules ] || { echo "::error::node_modules absent : lancer d'abord npm ci." >&2; exit 1; }
export MAESTRO_CLI_NO_ANALYTICS=1
maestro="$(command -v maestro || true)"
[ -n "$maestro" ] || maestro="$HOME/.maestro/bin/maestro"
[ -x "$maestro" ] || { echo "::error::Maestro introuvable." >&2; exit 1; }
grep -qxF "appId: $PACKAGE" "$FLOW" || { echo "::error::$FLOW ne vise pas $PACKAGE." >&2; exit 1; }

# Garde 2 : l'appli, si elle est là, vient d'adb (installer=null) pour chaque utilisateur Android,
# lu comme scripts/e2e.sh (-u : aussi une appli désinstallée en gardant ses données ou archivée).
# Sortie vide ou illisible, échec de pm : arrêt. Dans le doute, toujours l'arrêt.
guard_stop() {
  echo "::error::$1. Arrêt avant toute désinstallation : rien n'est effacé." >&2
  exit 1
}
users_out="$(adb_ shell pm list users | tr -d '\r')" ||
  guard_stop "Liste des utilisateurs Android illisible (échec de pm)"
mapfile -t user_ids < <(grep -oE 'UserInfo\{[0-9]+:' <<<"$users_out" | grep -oE '[0-9]+')
[ "${#user_ids[@]}" -gt 0 ] || guard_stop "Liste des utilisateurs Android illisible"
for user in "${user_ids[@]}"; do
  listing="$(adb_ shell pm list packages -u -i --user "$user" | tr -d '\r')" ||
    guard_stop "Liste des paquets de l'utilisateur Android $user illisible (échec de pm)"
  grep -q '^package:' <<<"$listing" ||
    guard_stop "Liste des paquets de l'utilisateur Android $user vide ou illisible"
  code=0
  installer="$(awk -v p="package:$PACKAGE" '$1 == p {
    found = 1; value = ""
    for (i = 2; i <= NF; i++) if ($i ~ /^installer=/) value = substr($i, 11)
    print value
  } END { exit !found }' <<<"$listing")" || code=$?
  [ "$code" -ne 1 ] || continue
  [ "$code" -eq 0 ] || guard_stop "Analyse de la liste de pm impossible (utilisateur Android $user)"
  [ "$installer" = "null" ] ||
    guard_stop "$PACKAGE est installé par « ${installer:-inconnu} » (utilisateur Android $user), pas par adb"
done

echo "== Installation sur $serial (efface les données de l'appli)"
adb_ uninstall "$PACKAGE" >/dev/null 2>&1 || true
adb_ install "$apk"

echo "== Sauvegardes fictives (calendrier, statistiques) dans Téléchargements"
work="$(mktemp -d)"
restore_screen() {
  if [ "$mode" = telephone ]; then
    adb_ shell wm size 411x914 || true
    adb_ shell wm density 160 || true
  else
    adb_ shell wm size reset || true
    adb_ shell wm density reset || true
  fi
  adb_ shell am broadcast -a com.android.systemui.demo -e command exit >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap restore_screen EXIT
today="$(adb_ shell date +%F | tr -d '\r')"
node --experimental-transform-types --disable-warning=ExperimentalWarning \
  scripts/e2e/sauvegarde-fictive.mjs "$work" "$today" >/dev/null
for backup in "${BACKUPS[@]}"; do
  [ -f "$work/$backup" ] || { echo "::error::$backup non écrite (jour $today hors du jeu)." >&2; exit 1; }
  adb_ shell rm -f "$DOWNLOADS/$backup"
  adb_ push "$work/$backup" "$DOWNLOADS/$backup"
done

echo "== Écran $size, $density dpi ; barre d'état de démonstration (10:00, batterie pleine)"
adb_ shell wm size "$size"
adb_ shell wm density "$density"
demo() { adb_ shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
adb_ shell settings put global sysui_demo_allowed 1
demo enter
demo clock -e hhmm 1000
demo battery -e level 100 -e plugged false
demo network -e wifi show -e level 4 -e mobile hide
demo notifications -e visible false

echo "== Parcours des captures"
"$maestro" --device "$serial" test --test-output-dir "$work/sortie" -e "PREFIXE=$mode" "$FLOW"

echo "== Captures sans alpha (Play : PNG 24 bits) dans $OUT"
mapfile -t shots < <(find "$work/sortie" -name "$mode-*.png" 2>/dev/null | sort)
[ "${#shots[@]}" -gt 0 ] || { echo "::error::Aucune capture produite." >&2; exit 1; }
mkdir -p "$OUT"
rm -f "$OUT/$mode"-*.png
for shot in "${shots[@]}"; do
  magick "$shot" -alpha off -define png:exclude-chunks=date,time "PNG24:$OUT/$(basename "$shot")"
  echo "  $OUT/$(basename "$shot")"
done
