#!/usr/bin/env bash
#
# Checks how bin/browserstack.js judges a BrowserStack run, and the list of
# browsers in browserstack.json.
#
# Usage: bash bin/check-browserstack.sh
# Exits 0 when every check passes, 1 when one does not (and names it).
#
# It starts no browser: it gives sample output of the runner to
# `node bin/browserstack.js --judge`.

cd "$(dirname "$0")/.." || exit 1

failed=0

fail() {
  echo "FAIL: $1"
  failed=1
}

# name, the exit code to expect, words the summary must hold, the output of the runner
judges() {
  local name=$1 want=$2 words=$3 out code
  out=$(printf '%s\n' "$4" | node bin/browserstack.js --judge 2>&1)
  code=$?
  if [ "$code" -ne "$want" ]; then
    fail "$name: exit $code, expected $want"
  elif ! echo "$out" | grep -q "$words"; then
    fail "$name: the summary lacks \"$words\""
  fi
}

clean() { # browser name
  echo "[$1] Failed: 353 tests, 345 passed, 0 failed, 0 skipped; ran for 0ms"
}

ten=$(for b in "OS X Tahoe, Safari 26.4" "OS X Golden Gate, Safari 27.0" "Windows 11, Chrome latest-1" \
  "Windows 10, Chrome 159.0" "Windows 11, Opera 142.0" "Windows 10, Opera 141.0" "Windows 8, Edge latest-1" \
  "Windows 7, Edge 109.0" "Windows 10, Firefox 162.0" "Windows 11, Firefox latest-1"; do clean "$b"; done)
nine=$(echo "$ten" | sed '$d')
eight=$(echo "$nine" | sed '$d')
nan="[Windows 8.1, Firefox latest-1] Passed: 353 tests, NaN passed, NaN failed, NaN skipped; ran for NaNms"

if [ ! -f bin/browserstack.js ]; then
  fail "there is no bin/browserstack.js"
else
  judges "every browser passes" 0 "10 of 10 browsers passed" "$ten"

  # The runner adds the failed counts up, and one report without numbers
  # turns the sum into NaN, which it takes for a pass.
  judges "a failing test beside a report without numbers" 1 "Windows 7, Edge 109.0: 3 failed" \
    "$(echo "$eight" | sed 's/\[Windows 7, Edge 109.0\] Failed: 353 tests, 345 passed, 0 failed/[Windows 7, Edge 109.0] Failed: 353 tests, 342 passed, 3 failed/')
$nan
All tests done, failures: NaN."

  judges "a report without numbers" 0 "1 gave a report without numbers" "$nine
$nan"
  judges "a browser that never reports" 0 "1 gave no report" "$nine"
  judges "a browser that BrowserStack refuses" 1 "refused" "$nine
Error from BrowserStack:  Error: Validation Failed - \`os_version\` invalid"
  judges "no report at all" 1 "No browser gave a result" "Launching 10 worker(s) for 10 run(s)."
  judges "a page that ran no tests" 1 "No browser gave a result" "[Windows 10, Chrome 159.0] Passed: 0 tests, 0 passed, 0 failed, 0 skipped; ran for 0ms"
fi

# The list of browsers. Internet Explorer is not supported any more and never
# reported. BrowserStack refused the four phones: their versions are gone.
list=$(node -p 'require("./browserstack.json").browsers.map((b) => typeof b === "string" ? b : "device:" + b.device).join("\n")')
echo "$list" | grep -q '^ie_' && fail "browserstack.json lists Internet Explorer"
echo "$list" | grep -q '^device:' && fail "browserstack.json lists a device: $(echo "$list" | grep '^device:' | head -1)"

# The scripts use the judge, not the runner's own exit code.
node -e '
  const scripts = require("./package.json").scripts;
  for (const [name, text] of Object.entries(scripts)) {
    if (/browserstack-runner/.test(text)) {
      console.log("FAIL: the script " + name + " calls browserstack-runner directly");
      process.exitCode = 1;
    }
  }
' || failed=1

# Two runs at once share one BrowserStack account, and the later one takes the
# tunnel: on the 6.10.0 release commit, the branch run and the tag run started
# together and no browser of the first one reported. The job waits its turn.
node -e '
  const text = require("fs").readFileSync(".github/workflows/main.yml", "utf8");
  const start = text.indexOf("  build_latest_browserstack:");
  const rest = text.slice(start + 1);
  const next = rest.search(/^  [a-z_]+:$/m);
  const job = start === -1 ? "" : rest.slice(0, next === -1 ? undefined : next);
  if (!/^    concurrency:\n      group: browserstack\n      cancel-in-progress: false$/m.test(job)) {
    console.log("FAIL: the BrowserStack job in .github/workflows/main.yml has no concurrency group \"browserstack\"");
    process.exitCode = 1;
  }
' || failed=1

if [ "$failed" -eq 0 ]; then
  echo "OK: a BrowserStack run fails on a failing test, and on nothing else that is not a result"
fi
exit "$failed"
