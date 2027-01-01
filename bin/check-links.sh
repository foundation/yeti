#!/usr/bin/env bash
#
# Checks that nothing points at the retired documentation domain.
# The version 6 docs live at foundationcss.com/f6/.
#
# Usage: bash bin/check-links.sh
# F6_SITE_PAGES names the folder of the site's docs pages, if it is not in
# ~/Websites/foundationcss.com.
# Exits 0 when every link is right, 1 when one is not (and names it).
#
# dist/ is left out because the release rebuilds it. test/ is left out
# because its addresses are sample input for form validation and links.
# docs/ is left out because it is the docs source as it was at the last docs
# build: its links are the old ones, and docs/README.md says so.

cd "$(dirname "$0")/.." || exit 1

# Written in two parts so this script does not match itself.
old='get\.'"foundation"
home='https://foundationcss.com/f6/'
pages="${F6_SITE_PAGES:-$HOME/Websites/foundationcss.com/src/pages/f6}"
paths=(. ':!dist' ':!test' ':!docs' ':!bin/check-links.sh')

failed=0

fail() {
  echo "FAIL: $1"
  failed=1
}

# 1. The old domain, which also catches the old contact address
left="$(git grep -I -n "$old" -- "${paths[@]}")"
if [ "$?" -gt 1 ]; then
  fail "git grep failed, so the old domain was not checked"
fi
if [ -n "$left" ]; then
  fail "$(echo "$left" | wc -l | tr -d ' ') line(s) still name the old domain:"
  echo "$left" | cut -c1-160
fi

# 2. The homepage of the npm package
actual="$(node -p 'require("./package.json").homepage')"
if [ "$actual" != "$home" ]; then
  fail "package.json homepage is $actual, not $home"
fi

# 3. Every linked docs page exists on the site
if [ -d "$pages" ]; then
  linked="$(git grep -I -h -o "${home}[A-Za-z0-9_-][A-Za-z0-9_-]*/" -- "${paths[@]}")"
  if [ "$?" -gt 1 ]; then
    fail "git grep failed, so the page names were not checked"
  fi
  for url in $(echo "$linked" | sort -u); do
    page="${url#"$home"}"
    page="${page%/}"
    if [ ! -f "$pages/$page.md" ]; then
      fail "no docs page for $url"
    fi
  done
else
  echo "NOTE: $pages is not on this machine, so the page names were not checked (set F6_SITE_PAGES to the folder)"
fi

if [ "$failed" -eq 0 ]; then
  echo "OK: the links point at $home"
fi
exit "$failed"
