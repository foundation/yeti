#!/usr/bin/env bash
#
# Checks the static server behind the visual test pages (gulp/visual-server.js).
# It starts the server, makes the requests, and stops it again.
#
# Usage: bash bin/check-visual-server.sh [port]
# Exits 0 when every request behaves, 1 when one does not (and names it),
# 2 when the check cannot run.

set -u

cd "$(dirname "$0")/.." || exit 2

port="${1:-38713}"
base="http://127.0.0.1:$port"

if [ ! -f _build/assets/css/foundation.css ]; then
  echo "run npx gulp build first"
  exit 2
fi

if curl -s -o /dev/null --max-time 2 "$base/"; then
  echo "something already answers on port $port; pass a free port as the first argument"
  exit 2
fi

work="$(mktemp -d)" || exit 2
server=""

cleanup() {
  if [ -n "$server" ]; then
    kill "$server" 2>/dev/null
    wait "$server" 2>/dev/null
  fi
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 2' INT TERM

node -e "require('./gulp/visual-server.js')({ port: Number(process.argv[1]) })" "$port" >"$work/server.log" 2>&1 &
server=$!

tries=0
until curl -s -o /dev/null --max-time 2 "$base/"; do
  tries=$((tries + 1))
  if [ "$tries" -ge 50 ] || ! kill -0 "$server" 2>/dev/null; then
    echo "FAIL: the server did not answer on port $port:"
    cat "$work/server.log"
    exit 1
  fi
  sleep 0.1
done

failed=0

fail() {
  echo "FAIL: $1"
  failed=1
}

# request PATH [curl options]: sets status, type and location; the body goes to $work/body
request() {
  local path="$1"
  shift
  : >"$work/body"
  : >"$work/headers"
  status="$(curl -s --max-time 10 -o "$work/body" -D "$work/headers" -w '%{http_code}' "$@" "$base$path")"
  type="$(tr -d '\r' <"$work/headers" | sed -n 's/^[Cc]ontent-[Tt]ype: *//p')"
  location="$(tr -d '\r' <"$work/headers" | sed -n 's/^[Ll]ocation: *//p')"
}

# expect PATH STATUS [TYPE] [TEXT IN BODY]
expect() {
  request "$1"
  [ "$status" = "$2" ] || fail "$1 answered $status, expected $2"
  if [ -n "${3:-}" ]; then
    case "$type" in
      "$3"*) ;;
      *) fail "$1 has Content-Type '$type', expected $3" ;;
    esac
  fi
  if [ -n "${4:-}" ]; then
    grep -qF "$4" "$work/body" || fail "$1 body does not contain $4"
  fi
}

# refused PATH: the path is sent as is, and must not give a file
refused() {
  request "$1" --path-as-is
  [ "$status" != "200" ] || fail "$1 answered 200"
  if cmp -s "$work/body" package.json; then
    fail "$1 sent the repository's package.json"
  fi
}

expect / 200 text/html 'href="abide/"'
expect /abide/ 200 text/html 'href="text.html"'
expect /abide/text.html 200 text/html
expect /assets/css/foundation.css 200 text/css
expect /assets/js/foundation.js 200
expect /assets/img/zurb-logo.svg 200 image/svg+xml
expect /motion-ui/dist/motion-ui.css 200 text/css
expect /no-such-file.html 404

# A folder without its slash redirects, so the relative links in it work
expect /abide 301
[ "$location" = "/abide/" ] || fail "/abide redirects to '$location', expected /abide/"
# A redirect must never point to another host
request //abide --path-as-is
[ "$location" = "/abide/" ] || fail "//abide redirects to '$location', expected /abide/"

refused /../package.json
refused /%2e%2e/package.json
refused /assets/%2e%2e/%2e%2e/package.json
refused /motion-ui/%2e%2e/%2e%2e/package.json
refused /..%2fpackage.json
# On Windows a backslash separates folders too
for path in /..%5c..%5cpackage.json /assets/..%5c..%5cpackage.json /motion-ui/..%5c..%5cpackage.json; do
  refused "$path"
  [ "$status" = "403" ] || fail "$path answered $status, expected 403"
done
expect /%zz 400
expect /abide/text.html%00 400

request / -X POST
[ "$status" = "405" ] || fail "POST / answered $status, expected 405"

request /abide/text.html --head
[ "$status" = "200" ] || fail "HEAD /abide/text.html answered $status, expected 200"

if [ "$failed" -eq 0 ]; then
  echo "OK: the visual test server behaves"
fi
exit "$failed"
