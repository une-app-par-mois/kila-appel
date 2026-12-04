#!/usr/bin/env bash
# Parcours de bout en bout Maestro (docs/CONVENTIONS.md §5.2, campagne de fin de jalon, tickets 016,
# 030, 042, 061 et 107a).
#   ./scripts/e2e.sh [--appareil-reel] <fichier.apk>
# EFFACE LES DONNÉES DE L'APPLI SUR L'APPAREIL : désinstallation, puis réinstallation de l'APK.
# Par défaut, seul un émulateur est accepté ; un téléphone branché est refusé, sauf
# `--appareil-reel` (décision du porteur du 2026-11-27).
# Le paquet est celui de l'appli publiée (ticket 106) : avant toute désinstallation, le script
# s'arrête si l'appli est installée autrement que par adb (store, gestionnaire de fichiers…), et,
# avec `--appareil-reel`, dès qu'elle est installée (ticket 107a, décision du porteur du 2026-12-04).
# Il s'arrête aussi sur une appli désinstallée en gardant ses données ou archivée, et, avant tout
# appel adb, si un parcours `.maestro/` vise un autre paquet.
set -euo pipefail

cd "$(dirname "$0")/.."

readonly PACKAGE="com.jitavision.presence"
readonly BACKUP_PREFIX="kila-e2e-"
readonly DOWNLOADS="/sdcard/Download"

usage() {
  echo "Usage : ./scripts/e2e.sh [--appareil-reel] <fichier.apk>" >&2
  exit 2
}

real_device=0
apk=""
for arg in "$@"; do
  case "$arg" in
    --appareil-reel) real_device=1 ;;
    -*) usage ;;
    *) [ -z "$apk" ] || usage; apk="$arg" ;;
  esac
done
[ -n "$apk" ] || usage
if [ ! -f "$apk" ]; then
  echo "::error::APK introuvable : $apk" >&2
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "::error::node_modules absent : lancer d'abord npm ci." >&2
  exit 1
fi

# Le générateur de la sauvegarde fictive a besoin de module.registerHooks (Node 22.15).
if ! node -e 'process.exit(typeof require("node:module").registerHooks === "function" ? 0 : 1)'; then
  echo "::error::Node 22.15 ou plus récent est nécessaire (version actuelle : $(node --version))." >&2
  exit 1
fi

# Aucune statistique envoyée par Maestro (ABS-01 côté outillage, réponse du porteur).
export MAESTRO_CLI_NO_ANALYTICS=1
maestro="$(command -v maestro || true)"
[ -n "$maestro" ] || maestro="$HOME/.maestro/bin/maestro"
if [ ! -x "$maestro" ]; then
  echo "::error::Maestro introuvable (voir README, « Tests de bout en bout »)." >&2
  exit 1
fi

# Les parcours doivent viser le paquet du script (ticket 107a) : sinon Maestro piloterait une autre
# appli que celle que la garde a contrôlée.
mismatched=()
while IFS= read -r line; do
  value="${line#*:appId:}"
  value="${value//[[:space:]]/}"
  [ "$value" = "$PACKAGE" ] || mismatched+=("${line%%:appId:*}")
done < <(grep -rE --include='*.yaml' '^appId:' .maestro)
if [ "${#mismatched[@]}" -gt 0 ]; then
  echo "::error::Parcours dont l'appId n'est pas $PACKAGE : ${mismatched[*]}" >&2
  exit 1
fi

echo "== Appareil"
mapfile -t devices < <(adb devices | awk 'NR > 1 && $2 == "device" { print $1 }')
if [ -n "${ANDROID_SERIAL:-}" ]; then
  serial="$ANDROID_SERIAL"
elif [ "${#devices[@]}" -eq 1 ]; then
  serial="${devices[0]}"
elif [ "${#devices[@]}" -eq 0 ]; then
  echo "::error::Aucun appareil adb : démarrer un émulateur." >&2
  exit 1
else
  echo "::error::Plusieurs appareils adb : choisir avec ANDROID_SERIAL=<numéro>." >&2
  exit 1
fi
# Un émulateur : propriété qemu à 1, quel que soit son numéro (émulateur relié en TCP compris).
qemu="$(adb -s "$serial" shell getprop ro.kernel.qemu | tr -d '\r')"
[ -n "$qemu" ] || qemu="$(adb -s "$serial" shell getprop ro.boot.qemu | tr -d '\r')"
if [ "$qemu" != "1" ]; then
  if [ "$real_device" -ne 1 ]; then
    echo "::error::$serial n'est pas un émulateur : refusé (ses données seraient effacées)." >&2
    echo "Pour un téléphone de test, relancer avec --appareil-reel." >&2
    exit 1
  fi
  echo "Appareil réel accepté (--appareil-reel) : $serial"
else
  echo "Émulateur : $serial"
fi
adb_() { adb -s "$serial" "$@"; }
# Android 13 (API 33) au moins : la permission de notification se demande (parcours de la relance).
sdk="$(adb_ shell getprop ro.build.version.sdk | tr -d '\r')"
if [[ ! "$sdk" =~ ^[0-9]+$ ]] || [ "$sdk" -lt 33 ]; then
  echo "::error::Android API 33 ou plus nécessaire (appareil : « $sdk »)." >&2
  exit 1
fi

# Garde du ticket 107a (ABS-05, données personnelles) : la désinstallation qui suit effacerait les
# données d'une appli installée depuis un store. Liste blanche, lue pour chaque utilisateur Android
# (le Dossier sécurisé Samsung en est un) : le script ne continue que si le paquet est absent, ou
# installé par adb (installateur « null »). Avec --appareil-reel, tout paquet installé l'arrête.
# Une appli désinstallée en gardant ses données (`pm uninstall -k`) ou archivée par le store
# n'apparaît qu'avec `pm list packages -u`, et `dumpsys package` la montre « installed=false » :
# elle arrête aussi le script. Tout autre cas l'arrête : autre installateur, sortie vide ou
# illisible, échec de pm ou de dumpsys. Dans le doute, toujours l'arrêt.
echo "== Appli déjà installée"
guard_stop() {
  echo "::error::$1. Arrêt avant toute désinstallation : rien n'est effacé." >&2
  echo "Si l'appli de cet appareil ne porte que des données de test, la désinstaller à la main, puis relancer." >&2
  exit 1
}
# Installateur du paquet exact (pas d'un paquet voisin) dans une liste de pm ; code 1 s'il est
# absent, tout autre code non nul est un échec d'analyse.
installer_of() {
  awk -v p="package:$PACKAGE" '$1 == p {
    found = 1; value = ""
    for (i = 2; i <= NF; i++) if ($i ~ /^installer=/) value = substr($i, 11)
    print value
  } END { exit !found }' <<<"$1"
}
if ! users_out="$(adb_ shell pm list users | tr -d '\r')"; then
  guard_stop "Liste des utilisateurs Android illisible (échec de pm)"
fi
mapfile -t user_ids < <(grep -oE 'UserInfo\{[0-9]+:' <<<"$users_out" | grep -oE '[0-9]+')
[ "${#user_ids[@]}" -gt 0 ] || guard_stop "Liste des utilisateurs Android illisible"
seen=0
for user in "${user_ids[@]}"; do
  # -u : aussi les paquets désinstallés en gardant leurs données, et les paquets archivés.
  if ! known="$(adb_ shell pm list packages -u -i --user "$user" | tr -d '\r')" ||
    ! installed="$(adb_ shell pm list packages -i --user "$user" | tr -d '\r')"; then
    guard_stop "Liste des paquets de l'utilisateur Android $user illisible (échec de pm)"
  fi
  for listing in "$known" "$installed"; do
    grep -q '^package:' <<<"$listing" ||
      guard_stop "Liste des paquets de l'utilisateur Android $user vide ou illisible"
  done
  code=0
  installer="$(installer_of "$known")" || code=$?
  if [ "$code" -eq 1 ]; then
    continue
  elif [ "$code" -ne 0 ]; then
    guard_stop "Analyse de la liste de pm impossible (utilisateur Android $user)"
  fi
  seen=1
  code=0
  installer_of "$installed" >/dev/null || code=$?
  if [ "$code" -eq 1 ]; then
    guard_stop "$PACKAGE est désinstallé en gardant ses données, ou archivé (utilisateur Android $user)"
  elif [ "$code" -ne 0 ]; then
    guard_stop "Analyse de la liste de pm impossible (utilisateur Android $user)"
  fi
  if [ "$real_device" -eq 1 ]; then
    guard_stop "$PACKAGE est installé (utilisateur Android $user) et --appareil-reel est demandé"
  fi
  if [ "$installer" != "null" ]; then
    guard_stop "$PACKAGE est installé par « ${installer:-inconnu} » (utilisateur Android $user), pas par adb"
  fi
done
# Second regard, celui du gestionnaire de paquets : il doit confirmer ce que les listes ont vu.
if ! dump="$(adb_ shell dumpsys package "$PACKAGE" | tr -d '\r')"; then
  guard_stop "État de $PACKAGE illisible (échec de dumpsys)"
fi
if grep -qF "Package [$PACKAGE]" <<<"$dump"; then
  [ "$seen" -eq 1 ] || guard_stop "$PACKAGE est connu du système mais absent des listes de pm"
  if grep -qE '^[[:space:]]*User [0-9]+:.*installed=false' <<<"$dump"; then
    guard_stop "$PACKAGE n'est pas installé pour un utilisateur Android (données gardées ou appli archivée)"
  fi
elif ! grep -qxF "Unable to find package: $PACKAGE" <<<"$dump"; then
  guard_stop "État de $PACKAGE illisible (dumpsys)"
elif [ "$seen" -eq 1 ]; then
  guard_stop "$PACKAGE est vu par pm mais pas par dumpsys"
fi

echo "== Installation (efface les données de l'appli)"
adb_ uninstall "$PACKAGE" >/dev/null 2>&1 || true
adb_ install "$apk"

echo "== Sauvegardes et CSV fictifs dans Téléchargements (aucun fichier versionné, SEC-13)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
# Le jour de l'appareil : les séances fictives tombent dans ses 30 derniers jours. Le jeu des
# statistiques (ticket 030) ne vaut que du 2026-11-25 au 2027-07-31 : sinon sa sauvegarde n'est pas
# écrite et les parcours du tag `statistiques` (statistiques, export CSV, rapport PDF) ne sont pas
# joués.
today="$(adb_ shell date +%F | tr -d '\r')"
if [[ ! "$today" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
  echo "::error::Date de l'appareil illisible : « $today » (attendu : AAAA-MM-JJ)." >&2
  exit 1
fi
node --experimental-transform-types --disable-warning=ExperimentalWarning \
  scripts/e2e/sauvegarde-fictive.mjs "$work" "$today"
# Import CSV du jalon 3 (ticket 042) : deux CSV fictifs (UTF-8 avec BOM, Windows-1252) et la
# sauvegarde qui porte leurs groupes.
node --experimental-transform-types --disable-warning=ExperimentalWarning \
  scripts/e2e/csv-fictifs.mjs "$work" "$today"
# Une sauvegarde par parcours (jalon 1, alerte, statistiques, volume de NF-08, import, calendrier),
# puis les CSV.
for file in "$work/$BACKUP_PREFIX"*.db "$work/$BACKUP_PREFIX"*.csv; do
  name="$(basename "$file")"
  adb_ shell rm -f "$DOWNLOADS/$name"
  adb_ push "$file" "$DOWNLOADS/$name"
done

echo "== Parcours Maestro"
excluded=()
if [ ! -f "$work/${BACKUP_PREFIX}statistiques.db" ]; then
  echo "::warning::Parcours statistiques, export-csv et rapport-pdf non joués : jour de l'appareil $today hors du jeu du 023." >&2
  excluded+=(statistiques)
fi
# Calendrier du jalon 4 (ticket 061, tag `calendrier`) : le stage tient dans la saison du jour
# (pas du 29 août au 1er septembre : J-1 ou J+3 en sortirait, le jeu n'est alors pas écrit), et la
# campagne finit avant
# minuit (pas après 22:30 : la séance de 23:59 resterait la suivante, le jour ne changerait pas).
clock="$(adb_ shell date +%H:%M | tr -d '\r')"
if [ ! -f "$work/${BACKUP_PREFIX}calendrier.db" ]; then
  echo "::warning::Parcours du calendrier non joués : jour de l'appareil $today hors du jeu du 061 (du 29/08 au 01/09)." >&2
  excluded+=(calendrier)
elif [[ ! "$clock" =~ ^[0-9]{2}:[0-9]{2}$ ]] || [[ "$clock" > "22:30" ]]; then
  echo "::warning::Parcours du calendrier non joués : heure de l'appareil « $clock » après 22:30." >&2
  excluded+=(calendrier)
fi
# Jours J-1, J+1, J+2 (JJ/MM/AAAA, saisis dans le formulaire du créneau), ces trois dates telles
# que la liste des créneaux les écrit (« 30/11, 02/12 et 03/12 », ou « 05, 06 et 07/12 » dans un
# même mois), et jours du mois de J-1, J, J+2, J+3 (libellés des pastilles de la frise), comptés
# depuis le jour de l'appareil.
day_of() {
  node -e 'const [t, n, f] = process.argv.slice(1);
    const d = new Date(`${t}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + Number(n));
    const [y, m, j] = d.toISOString().slice(0, 10).split("-");
    console.log(f === "d" ? String(Number(j)) : `${j}/${m}/${y}`);' "$today" "$1" "$2"
}
stage=("$(day_of -1 dmy)" "$(day_of 1 dmy)" "$(day_of 2 dmy)")
if [ "${stage[0]:3}" = "${stage[2]:3}" ]; then
  stage_dates="${stage[0]:0:2}, ${stage[1]:0:2} et ${stage[2]:0:5}"
else
  stage_dates="${stage[0]:0:5}, ${stage[1]:0:5} et ${stage[2]:0:5}"
fi
dates=(
  -e "DATE_J_1=${stage[0]}" -e "DATE_J1=${stage[1]}" -e "DATE_J2=${stage[2]}"
  -e "DATES_STAGE=$stage_dates" -e "JOUR_J_1=$(day_of -1 d)" -e "JOUR_J=$(day_of 0 d)"
  -e "JOUR_J2=$(day_of 2 d)" -e "JOUR_J3=$(day_of 3 d)"
)
skip=()
if [ "${#excluded[@]}" -gt 0 ]; then
  # Liste jointe par des virgules sans toucher à IFS (Semgrep, ifs-tampering).
  joined=$(printf '%s,' "${excluded[@]}")
  skip=(--exclude-tags "${joined%,}")
fi
"$maestro" --device "$serial" test "${skip[@]}" "${dates[@]}" .maestro
