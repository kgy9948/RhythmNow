#!/bin/sh
# 곡마다 따로, 한 번에 4개씩 동시에 검사 (더 늘리면 메모리 대역이 몰려 오히려 느리다)
cd "$(dirname "$0")/.." || exit 1
node tests/shop.mjs && node tests/memo.mjs && node tests/text.mjs && node tests/scenes-len.mjs && node tests/courses.mjs || exit 1
grep -oE "^    id: '[a-z]+'" web/js/songs.js | cut -d"'" -f2 | xargs -P 4 -I{} sh -c 'o=$(node tests/test.mjs {} 2>&1); r=$?; echo "$o"; exit $r'
