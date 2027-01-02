#!/usr/bin/env bash
#
# Prepares a release of Foundation for Sites 6 on the v6 branch.
#
# Usage: bash bin/release.sh <version> [--no-ci]
#   <version>  the new version, such as 6.10.0 or 6.10.1-rc.1
#   --no-ci    do not ask GitHub whether CI passed on this commit
#
# It checks that the tree is ready, runs the tests, puts the version into
# every file that names it, builds dist/ and builds the download ZIP.
# It never commits, tags, pushes or publishes. It ends with the commands
# for that, so that you read the diff first. RELEASING.md has the whole
# process.

set -u
cd "$(dirname "$0")/.." || exit 1

stop() {
  echo "STOP: $1" >&2
  exit 1
}

step() {
  printf '\n== %s\n' "$1"
}

version=""
ci=1
for arg in "$@"; do
  case "$arg" in
    --no-ci) ci=0 ;;
    -*) echo "Usage: bash bin/release.sh <version> [--no-ci]" >&2; exit 2 ;;
    *) version=$arg ;;
  esac
done
if [ -z "$version" ]; then
  echo "Usage: bash bin/release.sh <version> [--no-ci]" >&2
  exit 2
fi

# Major.Minor.Patch, and the patch is there even when it is 0.
if ! echo "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$'; then
  stop "$version is not a version. Write all three numbers, such as 6.10.0 or 6.10.1-rc.1."
fi
current=$(node -p 'require("./package.json").version')
if [ "$version" = "$current" ]; then
  stop "package.json is already at $version."
fi

step "Where we are"
branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$branch" != "v6" ]; then
  stop "this is the $branch branch. Version 6 is released from v6."
fi
if [ -n "$(git status --porcelain)" ]; then
  stop "the working tree has changes. Commit them or remove them first."
fi
git fetch -q origin v6 || stop "could not fetch v6 from origin."
head=$(git rev-parse HEAD)
if [ "$head" != "$(git rev-parse origin/v6)" ]; then
  stop "v6 is not level with origin/v6. Push or pull first, so that CI runs on the commit you release."
fi
if git rev-parse -q --verify "refs/tags/v$version" > /dev/null; then
  stop "the tag v$version exists already."
fi
echo "v6 at ${head:0:9}, level with origin, $current -> $version"

if [ "$ci" -eq 1 ]; then
  step "CI on this commit"
  command -v gh > /dev/null || stop "the gh command is missing. Install it, or pass --no-ci."
  result=$(gh run list --branch v6 --commit "$head" --limit 1 --json status,conclusion \
    -q '.[0] | "\(.status) \(.conclusion)"' 2> /dev/null)
  if [ "$result" != "completed success" ]; then
    stop "CI has not passed on ${head:0:9} (GitHub says: ${result:-no run}). Wait for it, or pass --no-ci."
  fi
  echo "passed"
fi

step "Tools"
yarn_version=$(yarn --version)
case "$yarn_version" in
  1.*) echo "yarn $yarn_version, node $(node --version)" ;;
  *) stop "yarn is $yarn_version. This branch needs Yarn 1.22." ;;
esac

step "Checks"
bash bin/check-release.sh || stop "bin/check-release.sh failed."
bash bin/check-links.sh || stop "bin/check-links.sh failed."
bash bin/check-no-docs.sh || stop "bin/check-no-docs.sh failed."

step "Tests (the browser tests need the display to be on)"
log=$(mktemp)
yarn test > "$log" 2>&1
code=$?
sed 's/\x1b\[[0-9;]*m//g' "$log" | grep -E '^ +[0-9]+ (passing|failing|pending)'
if [ "$code" -ne 0 ]; then
  stop "yarn test failed. The output is in $log"
fi
rm -f "$log"

step "Audit (for your information; the package has no runtime dependencies)"
yarn audit --summary 2> /dev/null | grep -E 'vulnerabilities|Severity' || true

step "Version $version and dist/"
back="Put the tree back with: git restore . && git clean -fdq dist"
log=$(mktemp)
if ! RELEASE_VERSION="$version" npx gulp deploy:prep > "$log" 2>&1; then
  tail -30 "$log"
  stop "the build failed. Its output is in $log  $back  Then run this again."
fi
rm -f "$log"

# Only the versioned files and dist/ are searched: other files may name a
# version in a sentence.
left=$(node -p 'require("./gulp/config.js").VERSIONED_FILES.join("\n")' |
  while IFS= read -r file; do
    [ -f "$file" ] && grep -qF "$current" "$file" && printf '%s ' "$file"
  done
  git grep -lF "$current" -- dist | tr '\n' ' ')
if [ -n "$left" ]; then
  stop "these files still name $current: $left"
fi
# The minified CSS has no banner, so it names no version.
for file in package.json dist/js/foundation.js dist/js/foundation.min.js dist/css/foundation.css; do
  grep -qF "$version" "$file" || stop "$file does not name $version."
done
bash bin/check-release.sh || stop "bin/check-release.sh failed after the build."

step "Download ZIP"
zip=.customizer/Foundation-Sites-CSS.zip
rm -f "$zip"
log=$(mktemp)
if ! npx gulp customizer --output=.customizer/Foundation-Sites-CSS > "$log" 2>&1; then
  tail -30 "$log"
  stop "the customizer failed. Its output is in $log"
fi
rm -f "$log"
unzip -p "$zip" js/vendor/foundation.js | grep -qF "'$version'" || stop "$zip does not hold version $version."
echo "$zip: $(unzip -l "$zip" | tail -1 | awk '{print $2}') files, $(wc -c < "$zip" | tr -d ' ') bytes"

step "Ready. Nothing is committed."
echo "$(git status --short | wc -l | tr -d ' ') files changed."
cat << EOF

Read the diff (git diff --stat, git diff -- . ':!dist'), then:

  git commit -am "chore: bump to version $version"
  git tag -a v$version -m "v$version"
  git push origin v6 --follow-tags

  npm publish --dry-run          # look at the file list: about 341 files
  npm publish                    # a release candidate: add --tag beta

  # Only after the push above. --verify-tag stops if the tag is not on GitHub;
  # without it GitHub makes the tag itself, on the develop branch, which is Yeti.
  gh release create v$version --verify-tag --title "Foundation v$version Release" --notes-file <your notes>

Then the steps in RELEASING.md under "After the publish": the download
ZIP ($zip), the website, Packagist and the security advisory.
EOF
