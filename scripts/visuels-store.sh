#!/usr/bin/env bash
# Visuels de la fiche Google Play (ticket 101), lancé une fois sur le poste ; les PNG sont commités.
#   store/android/feature-graphic.png : visuel principal 1024x500, PNG 24 bits sans alpha ;
#   store/android/icon-512.png : icône 512x512, PNG 32 bits, réduite depuis assets/images/icon.png.
# Outil : ImageMagick 7 (`magick`), comme scripts/icones.sh ; aucune dépendance npm (ABS-07).
# Couleurs de design/CHARTE.md §3, polices IBM Plex embarquées (assets/fonts/), rien de chargé.
# Le cahier de la charte : papier à petits carreaux, marge rouge, encre bleue ; le symbole vient de
# l'avant-plan adaptatif (sans fond, posé sur les carreaux). Les éléments clés restent au centre
# (Play peut rogner les bords) ; aucun slogan promotionnel ni appel à l'action.
set -euo pipefail

cd "$(dirname "$0")/.."
out=store/android
mkdir -p "$out"

papier='#FBFAF6'
encre='#1F3A93'
marge='#C83C3C'
quadrillage='#DCE3F0'
texte='#1B2233'
secondaire='#667085'
bold=assets/fonts/IBMPlexSans-Bold.ttf
regular=assets/fonts/IBMPlexSans.ttf
# Sans métadonnées de date : un nouveau passage donne le même fichier.
nodate=(-define png:exclude-chunks=date,time)

magick assets/images/icon.png -resize 512x512 "${nodate[@]}" "PNG32:$out/icon-512.png"

# Petits carreaux de 25 px, puis la marge rouge du cahier à gauche.
grid=""
for x in $(seq 0 25 1024); do grid+="line $x,0 $x,500 "; done
for y in $(seq 0 25 500); do grid+="line 0,$y 1024,$y "; done

magick -size 1024x500 "xc:$papier" \
  -stroke "$quadrillage" -strokewidth 1 -draw "$grid" \
  -stroke "$marge" -strokewidth 3 -draw "line 112,0 112,500" \
  \( assets/images/adaptive-icon.png -trim +repage -resize 190x190 \) -geometry +190+155 -composite \
  -stroke none -fill "$texte" -font "$bold" -pointsize 96 -kerning -3 \
  -annotate +420+235 'Ki&La' \
  -fill "$encre" -font "$bold" -pointsize 40 -kerning 0 \
  -annotate +422+300 'L’appel de votre groupe' \
  -fill "$secondaire" -font "$regular" -pointsize 30 \
  -annotate +422+352 'Hors ligne · sans compte' \
  -alpha off "${nodate[@]}" "PNG24:$out/feature-graphic.png"
