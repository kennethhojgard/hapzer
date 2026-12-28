#!/bin/sh
# Bygger udkastet til design/haps-udkast/ud (lægges ikke i git)
set -e
cd "$(dirname "$0")"
npx vite build
python3 pak.py
