#!/usr/bin/env bash
# Tăng số phiên bản để trình duyệt của mọi người tự tải bản mới: ./bump-version.sh
set -euo pipefail
cd "$(dirname "$0")"
old=$(tr -d '[:space:]' < version.txt)
new=$((old + 1))
sed -i "s/?v=$old/?v=$new/g" index.html js/app.js js/store.js js/art.js js/lock.js
sed -i "s/var BUILD = '$old'/var BUILD = '$new'/" index.html
echo "$new" > version.txt
echo "phiên bản $old -> $new"
