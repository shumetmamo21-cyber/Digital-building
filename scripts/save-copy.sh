#!/bin/sh
# Copies the source (no packages, data or secrets) to another folder. Usage: scripts/save-copy.sh /target/folder
set -eu
[ -n "${1:-}" ] || { echo "Give a folder"; exit 1; }
mkdir -p "$1"
git ls-files -z --cached --others --exclude-standard | xargs -0 tar cf - | tar xf - -C "$1"
