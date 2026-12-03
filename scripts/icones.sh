#!/usr/bin/env bash
# Icônes de l'appli (ticket 082, charte §2), lancé une fois sur le poste ; les PNG sont commités.
# Outil : ImageMagick 7 (`magick`), aucune dépendance npm (ABS-07).
#
# Le rendu SVG d'ImageMagick du poste (sans librsvg) ne dessine ni les couleurs ni les traits de
# design/logo.svg : le symbole est donc transcrit élément par élément en MVG, mêmes coordonnées
# (viewBox 64), mêmes couleurs, mêmes épaisseurs. Toute modification du logo se reporte ici.
set -euo pipefail

cd "$(dirname "$0")/.."
out=assets/images
mkdir -p "$out"

papier='#FBFAF6'
encre='#1F3A93'
marge='#C83C3C'
quadrillage='#DCE3F0'
blanc='#FFFFFF'

# symbole <échelle> <décalage> <fond du cahier> <marge> <quadrillage> <opacité du quadrillage>
symbole() {
  cat <<MVG
translate $2,$2
scale $1,$1
stroke-linecap butt
stroke-linejoin miter
fill $3
stroke $encre
stroke-width 3
roundrectangle 6,4 58,60 6,6
fill none
stroke $4
line 18,4 18,60
stroke $5
stroke-opacity $6
stroke-width 2
line 24,18 50,18
line 24,28 50,28
line 24,38 50,38
line 24,48 50,48
stroke-opacity 1
stroke $encre
stroke-width 6
stroke-linecap round
stroke-linejoin round
path 'M26 34l7 7 15-16'
MVG
}

# Icône 1024 opaque : symbole de 784 px (12,25 px par unité), espace de protection ≥ 12 unités.
magick -size 1024x1024 "xc:$papier" -draw "$(symbole 12.25 120 "$blanc" "$marge" "$quadrillage" 1)" \
  -alpha off "PNG24:$out/icon.png"

# Avant-plan adaptatif : 6,875 px par unité (440 px), coins du cahier à 256 px du centre ; avec
# 12 unités de protection (82,5 px), 338,5 px, sous le rayon visible de 341 px (72/108 dp).
magick -size 1024x1024 xc:none -draw "$(symbole 6.875 292 "$blanc" "$marge" "$quadrillage" 1)" \
  "PNG32:$out/adaptive-icon.png"

# Monochrome (icônes à thème, Android 13+, seul l'alpha compte) : même silhouette, Encre seule,
# cahier sans fond, quadrillage à 40 % pour garder la hiérarchie.
magick -size 1024x1024 xc:none -draw "$(symbole 6.875 292 none "$encre" "$encre" 0.4)" \
  "PNG32:$out/adaptive-icon-monochrome.png"
