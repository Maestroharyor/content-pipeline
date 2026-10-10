#!/bin/zsh
# Close out a project: captions, posting-size export + delivery, and the ledger row.
# Usage: scripts/finish.sh <slug> <cards>
set -e
cd "$(dirname "$0")/.."
slug=$1; cards=$2
npm run copy -- --project "$slug" >/dev/null
npm run export-post -- --project "$slug" >/dev/null
python3 - "$slug" "$cards" <<'PY'
import pathlib, re, sys
slug, cards = sys.argv[1], sys.argv[2]
p = pathlib.Path('VIDEOS.md'); t = p.read_text()
t2 = re.sub(r"(\| `" + re.escape(slug) + r"` \|[^\n]*\| )todo( \| )—( \|)", r"\1done\g<2>" + cards + r"\3", t)
assert t2 != t, 'ledger row not matched for ' + slug
p.write_text(t2)
print(slug + ': done, ' + cards + ' cards')
PY
