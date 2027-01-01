#!/usr/bin/env bash
#
# Checks that the documentation build is gone from this repository.
# The version 6 docs live at foundationcss.com/f6/.
#
# Usage: bash bin/check-no-docs.sh
# Exits 0 when nothing is left, 1 when something is (and names it).

cd "$(dirname "$0")/.." || exit 1

failed=0

fail() {
  echo "FAIL: $1"
  failed=1
}

# 1. The docs folder: what git tracks, not what is on disk.
#    A checkout can hold local files under docs/ that git leaves out.
if ! tracked="$(git ls-files docs)"; then
  fail "git ls-files does not run, so the docs folder was not checked"
  exit 1
fi
if [ -n "$tracked" ]; then
  fail "git tracks $(echo "$tracked" | wc -l | tr -d ' ') file(s) under docs/, the first ones:"
  echo "$tracked" | head -n 5
fi

# 2. The gulp tasks
if tasks="$(npx --no-install gulp --tasks-simple 2>&1)"; then
  left="$(echo "$tasks" | grep -E '^(docs.*|sass:docs|javascript:docs)$')"
  if [ "$?" -gt 1 ]; then
    fail "grep failed, so the gulp tasks were not checked"
  fi
  if [ -n "$left" ]; then
    fail "gulp still has docs tasks: $(echo "$left" | tr '\n' ' ')"
  fi
else
  fail "gulp --tasks-simple does not run:"
  echo "$tasks"
fi

# 3. References in the build files
refs="$(grep -rnE 'foundation-docs|panini|supercollider|gulp-cache-bust|docs/(pages|layout|partials|assets)' gulpfile.js gulp package.json .github)"
if [ "$?" -gt 1 ]; then
  fail "grep failed, so the build files were not all checked"
fi
if [ -n "$refs" ]; then
  fail "the build files still name the docs:"
  echo "$refs"
fi

# 4. The packages
for name in foundation-docs panini supercollider gulp-cache-bust; do
  grep -q "\"$name\":" package.json
  status=$?
  if [ "$status" -eq 0 ]; then
    fail "package.json still lists $name"
  elif [ "$status" -gt 1 ]; then
    fail "grep failed, so package.json was not checked for $name"
  fi
done

if [ "$failed" -eq 0 ]; then
  echo "OK: the docs build is gone"
fi
exit "$failed"
