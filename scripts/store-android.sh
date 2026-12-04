#!/usr/bin/env bash
# Fiche Google Play (ticket 101) : visuels, puis captures sur un émulateur seulement.
#   ./scripts/store-android.sh visuels
#   ANDROID_SERIAL=emulator-<port> ./scripts/store-android.sh <telephone|tablette> <fichier.apk>
# `visuels` : feature-graphic.png (1024x500, PNG 24 bits) et icon-512.png (PNG 32 bits), ImageMagick
# comme scripts/icones.sh, couleurs de design/CHARTE.md §3, polices IBM Plex embarquées.
# Captures : EFFACENT LES DONNÉES DE L'APPLI SUR L'ÉMULATEUR (désinstallation, réinstallation).
# Garde propre au script (décision du porteur du 2026-12-04) : numéro `emulator-<port>` et
# `ro.kernel.qemu` à 1, aucune option pour un appareil réel ; contrôles de scripts/e2e.sh sur
# l'appli déjà installée. Données : sauvegarde fictive (scripts/e2e/sauvegarde-captures.mjs).
# Téléphone : 1080x1920 (9:16) à 420 dpi ; tablette : 1440x2560 (9:16) à 320 dpi. Taille, densité,
# barre d'état de démonstration et Ne pas déranger sont remis comme avant, même en cas d'échec.
set -euo pipefail

cd "$(dirname "$0")/.."

readonly PACKAGE="com.jitavision.presence"
readonly FLOW=".maestro/captures/captures-store.yaml"
readonly BACKUP="kila-e2e-captures.db"
readonly DOWNLOADS="/sdcard/Download"
readonly OUT="store/android"
# Sans métadonnées de date : un nouveau passage sur la même image donne le même fichier.
readonly NODATE=(-define png:exclude-chunks=date,time)

usage() {
  echo "Usage : ./scripts/store-android.sh visuels" >&2
  echo "        ANDROID_SERIAL=emulator-<port> ./scripts/store-android.sh <telephone|tablette> <fichier.apk>" >&2
  exit 2
}

visuals() {
  local grid="" x y
  magick assets/images/icon.png -resize 512x512 "${NODATE[@]}" "PNG32:$OUT/icon-512.png"
  # Petits carreaux de 25 px (Quadrillage), marge rouge, symbole de l'avant-plan adaptatif (sans
  # fond), nom et deux lignes ; éléments clés au centre, sans slogan ni appel à l'action.
  for x in $(seq 0 25 1024); do grid+="line $x,0 $x,500 "; done
  for y in $(seq 0 25 500); do grid+="line 0,$y 1024,$y "; done
  magick -size 1024x500 'xc:#FBFAF6' \
    -stroke '#DCE3F0' -strokewidth 1 -draw "$grid" \
    -stroke '#C83C3C' -strokewidth 3 -draw "line 112,0 112,500" \
    \( assets/images/adaptive-icon.png -trim +repage -resize 190x190 \) -geometry +190+155 -composite \
    -stroke none -fill '#1B2233' -font assets/fonts/IBMPlexSans-Bold.ttf -pointsize 96 -kerning -3 \
    -annotate +420+235 'Ki&La' \
    -fill '#1F3A93' -pointsize 40 -kerning 0 -annotate +422+300 'L’appel de votre groupe' \
    -fill '#667085' -font assets/fonts/IBMPlexSans.ttf -pointsize 30 \
    -annotate +422+352 'Hors ligne · sans compte' \
    -alpha off "${NODATE[@]}" "PNG24:$OUT/feature-graphic.png"
}

if [ "${1:-}" = visuels ] && [ "$#" -eq 1 ]; then
  mkdir -p "$OUT"
  visuals
  exit 0
fi
[ "$#" -eq 2 ] || usage
mode="$1"
apk="$2"
case "$mode" in
  telephone) size=1080x1920 density=420 ;;
  tablette) size=1440x2560 density=320 ;;
  *) usage ;;
esac

# Garde 1 : un émulateur désigné, jamais un choix implicite parmi les appareils branchés.
serial="${ANDROID_SERIAL:-}"
if [[ ! "$serial" =~ ^emulator-[0-9]+$ ]]; then
  echo "::error::ANDROID_SERIAL doit désigner un émulateur (emulator-<port>) : « $serial » refusé." >&2
  exit 1
fi
adb_() { adb -s "$serial" "$@"; }
fail() { echo "::error::$1" >&2; exit 1; }
qemu="$(adb_ shell getprop ro.kernel.qemu | tr -d '\r')"
[ "$qemu" = "1" ] || fail "$serial n'est pas un émulateur (ro.kernel.qemu = « $qemu ») : refusé."

# Contrôles préalables.
[ -f "$apk" ] || fail "APK introuvable : $apk"
[ -d node_modules ] || fail "node_modules absent : lancer d'abord npm ci."
command -v magick >/dev/null || fail "ImageMagick (magick) introuvable."
export MAESTRO_CLI_NO_ANALYTICS=1
maestro="$(command -v maestro || true)"
[ -n "$maestro" ] || maestro="$HOME/.maestro/bin/maestro"
[ -x "$maestro" ] || fail "Maestro introuvable."
grep -qxF "appId: $PACKAGE" "$FLOW" || fail "$FLOW ne vise pas $PACKAGE."
today="$(adb_ shell date +%F | tr -d '\r')"
clock="$(adb_ shell date +%H:%M | tr -d '\r')"
[[ "$today" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ && "$clock" =~ ^[0-9]{2}:[0-9]{2}$ ]] ||
  fail "Date de l'appareil illisible : « $today $clock »."

# Garde 2, reprise de scripts/e2e.sh (ticket 107a) : pour chaque utilisateur Android, l'appli est
# absente ou installée par adb (installer=null) ; vue seulement avec -u (désinstallée en gardant
# ses données, ou archivée), elle arrête ; puis dumpsys doit confirmer les listes. Sortie vide ou
# illisible, échec de pm ou de dumpsys : arrêt. Dans le doute, toujours l'arrêt.
guard_stop() { fail "$1. Arrêt avant toute désinstallation : rien n'est effacé"; }
installer_of() {
  awk -v p="package:$PACKAGE" '$1 == p {
    found = 1; value = ""
    for (i = 2; i <= NF; i++) if ($i ~ /^installer=/) value = substr($i, 11)
    print value
  } END { exit !found }' <<<"$1"
}
users_out="$(adb_ shell pm list users | tr -d '\r')" ||
  guard_stop "Liste des utilisateurs Android illisible (échec de pm)"
mapfile -t user_ids < <(grep -oE 'UserInfo\{[0-9]+:' <<<"$users_out" | grep -oE '[0-9]+')
[ "${#user_ids[@]}" -gt 0 ] || guard_stop "Liste des utilisateurs Android illisible"
seen=0
for user in "${user_ids[@]}"; do
  known="$(adb_ shell pm list packages -u -i --user "$user" | tr -d '\r')" &&
    installed="$(adb_ shell pm list packages -i --user "$user" | tr -d '\r')" ||
    guard_stop "Liste des paquets de l'utilisateur Android $user illisible (échec de pm)"
  for listing in "$known" "$installed"; do
    grep -q '^package:' <<<"$listing" ||
      guard_stop "Liste des paquets de l'utilisateur Android $user vide ou illisible"
  done
  code=0
  installer="$(installer_of "$known")" || code=$?
  [ "$code" -ne 1 ] || continue
  [ "$code" -eq 0 ] || guard_stop "Analyse de la liste de pm impossible (utilisateur Android $user)"
  seen=1
  code=0
  installer_of "$installed" >/dev/null || code=$?
  [ "$code" -ne 1 ] ||
    guard_stop "$PACKAGE est désinstallé en gardant ses données, ou archivé (utilisateur Android $user)"
  [ "$code" -eq 0 ] || guard_stop "Analyse de la liste de pm impossible (utilisateur Android $user)"
  [ "$installer" = "null" ] ||
    guard_stop "$PACKAGE est installé par « ${installer:-inconnu} » (utilisateur Android $user), pas par adb"
done
dump="$(adb_ shell dumpsys package "$PACKAGE" | tr -d '\r')" ||
  guard_stop "État de $PACKAGE illisible (échec de dumpsys)"
if grep -qF "Package [$PACKAGE]" <<<"$dump"; then
  [ "$seen" -eq 1 ] || guard_stop "$PACKAGE est connu du système mais absent des listes de pm"
  ! grep -qE '^[[:space:]]*User [0-9]+:.*installed=false' <<<"$dump" ||
    guard_stop "$PACKAGE n'est pas installé pour un utilisateur Android (données gardées ou archivée)"
elif ! grep -qxF "Unable to find package: $PACKAGE" <<<"$dump"; then
  guard_stop "État de $PACKAGE illisible (dumpsys)"
elif [ "$seen" -eq 1 ]; then
  guard_stop "$PACKAGE est vu par pm mais pas par dumpsys"
fi

echo "== Installation sur $serial (efface les données de l'appli)"
adb_ uninstall "$PACKAGE" >/dev/null 2>&1 || true
adb_ install "$apk"

echo "== Sauvegarde fictive des captures dans Téléchargements"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
node --experimental-transform-types --disable-warning=ExperimentalWarning \
  scripts/e2e/sauvegarde-captures.mjs "$work/$BACKUP" "$today" "$clock"
adb_ shell rm -f "$DOWNLOADS/$BACKUP"
adb_ push "$work/$BACKUP" "$DOWNLOADS/$BACKUP"

# Réglages lus avant d'y toucher : réglage forcé (« Override ») remis tel quel, sinon `reset`.
override() { sed -n "s/^Override $1: *//p" <<<"$2" | head -n 1; }
old_size="$(override size "$(adb_ shell wm size | tr -d '\r')")"
old_density="$(override density "$(adb_ shell wm density | tr -d '\r')")"
old_demo="$(adb_ shell settings get global sysui_demo_allowed | tr -d '\r')"
old_zen="$(adb_ shell settings get global zen_mode | tr -d '\r')"
restore_screen() {
  adb_ shell wm size "${old_size:-reset}" || true
  adb_ shell wm density "${old_density:-reset}" || true
  adb_ shell am broadcast -a com.android.systemui.demo -e command exit >/dev/null 2>&1 || true
  if [[ "$old_demo" =~ ^[0-9]+$ ]]; then
    adb_ shell settings put global sysui_demo_allowed "$old_demo" || true
  else
    adb_ shell settings delete global sysui_demo_allowed >/dev/null || true
  fi
  case "$old_zen" in
    1) adb_ shell cmd notification set_dnd priority || true ;;
    2) adb_ shell cmd notification set_dnd none || true ;;
    3) adb_ shell cmd notification set_dnd alarms || true ;;
  esac
  rm -rf "$work"
}
trap restore_screen EXIT

echo "== Écran $size, $density dpi ; barre d'état de démonstration, Ne pas déranger coupé"
adb_ shell wm size "$size"
adb_ shell wm density "$density"
[ "$old_zen" = 0 ] || adb_ shell cmd notification set_dnd off
demo() { adb_ shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
adb_ shell settings put global sysui_demo_allowed 1
demo enter
demo clock -e hhmm 1000
demo battery -e level 100 -e plugged false
demo network -e wifi show -e level 4 -e mobile hide
demo notifications -e visible false
demo status -e volume hide -e alarm hide -e mute hide -e location hide

echo "== Parcours des captures"
"$maestro" --device "$serial" test --test-output-dir "$work/sortie" -e "PREFIXE=$mode" "$FLOW"

echo "== Captures sans alpha (Play : PNG 24 bits) dans $OUT/captures"
mapfile -t shots < <(find "$work/sortie" -name "$mode-*.png" 2>/dev/null | sort)
[ "${#shots[@]}" -gt 0 ] || fail "Aucune capture produite."
mkdir -p "$OUT/captures"
rm -f "$OUT/captures/$mode"-*.png
for shot in "${shots[@]}"; do
  magick "$shot" -alpha off "${NODATE[@]}" "PNG24:$OUT/captures/$(basename "$shot")"
  echo "  $OUT/captures/$(basename "$shot")"
done
