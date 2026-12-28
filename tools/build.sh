#!/bin/bash
# Makes the small, fast files the site loads. Edit main.js, os.js, styles.css and the rest as always, then run: tools/build.sh
# desk.min.js = main.js + room-look, sound, room-utils, cat and the parts of three.js the desk uses, in one file (no chain of downloads)
# site.min.js = content, track, icons, os, music, assistant, in the order they used to load
set -e; cd "$(dirname "$0")/.."
B="${ESBUILD:-npx --yes esbuild@0.27.0}"
$B main.js --bundle --minify --format=esm --target=es2022 --alias:three=./vendor/three/build/three.module.min.js --alias:three/addons=./vendor/three/examples/jsm --outfile=desk.min.js --log-level=warning
for f in content track icons os music assistant; do $B $f.js --minify-whitespace --minify-syntax --target=es2022 --log-level=warning; echo ";"; done > site.min.js
$B styles.css --minify --target=chrome100,safari15.4,firefox100 --log-level=warning > styles.min.css
ls -la desk.min.js site.min.js styles.min.css | awk '{print $5, $9}'
