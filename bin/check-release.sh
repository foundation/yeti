#!/usr/bin/env bash
#
# Checks that the repository is safe to release from.
#
# Usage: bash bin/check-release.sh
# Exits 0 when every check passes, 1 when one does not (and names it).
#
# It changes nothing: it packs with --dry-run and only reads the gulp tasks.

cd "$(dirname "$0")/.." || exit 1

failed=0

fail() {
  echo "FAIL: $1"
  failed=1
}

# 1. The npm package holds only what users need, and only files Git tracks.
#    Without a "files" list, npm packs every file in the folder that no
#    ignore rule names, so files that are not in Git would be published.
pack=$(npm pack --dry-run --json --ignore-scripts 2>/dev/null |
  node -e '
    let text = "";
    process.stdin.on("data", (d) => (text += d)).on("end", () => {
      const files = JSON.parse(text.slice(text.indexOf("[")))[0].files.map((f) => f.path);
      const tracked = new Set(require("child_process")
        .execSync("git ls-files", { maxBuffer: 1e8 }).toString().split("\n"));
      const allowed = new Set(["_vendor", "assets", "dist", "js", "scss",
        "LICENSE", "README.md", "package.json"]);
      const pkg = require("./package.json");
      const out = [];
      const untracked = files.filter((f) => !tracked.has(f));
      if (untracked.length) out.push(`the package holds ${untracked.length} files that Git does not track, such as ${untracked[0]}`);
      const extra = [...new Set(files.map((f) => f.split("/")[0]))].filter((t) => !allowed.has(t));
      if (extra.length) out.push(`the package holds more than it should: ${extra.join(", ")}`);
      for (const need of [pkg.main, pkg.module, pkg.typings, "dist/css/foundation.css",
        "dist/css/foundation.min.css", "dist/js/foundation.min.js", "scss/foundation.scss",
        "scss/settings/_settings.scss", "js/foundation.core.js", "assets/foundation.scss",
        "_vendor/sassy-lists/stylesheets/helpers/_true.scss", "LICENSE", "README.md"]) {
        if (!files.includes(need)) out.push(`the package lacks ${need}`);
      }
      console.log(out.join("\n"));
    });
  ')
if [ -n "$pack" ]; then
  while IFS= read -r line; do fail "$line"; done <<< "$pack"
fi

# 2. The deploy task releases from v6. The develop branch is Yeti now.
push=$(grep -n 'git push' gulp/tasks/deploy.js | grep -v '^[0-9]*: *//')
if ! echo "$push" | grep -q 'git push origin v6 --follow-tags'; then
  fail "gulp/tasks/deploy.js does not push v6"
fi
if echo "$push" | grep -qE 'origin (develop|master)'; then
  fail "gulp/tasks/deploy.js pushes develop or master"
fi
# An annotated tag, because --follow-tags does not push a lightweight one.
if ! grep -q "git tag -a v" gulp/tasks/deploy.js; then
  fail "gulp/tasks/deploy.js does not make an annotated tag"
fi

# 3. The deploy tasks do not run deploy:settings. It writes the settings file
#    again, and the result needs corrections by hand (see the task).
tasks=$(npx gulp --tasks-json 2>/dev/null |
  node -e '
    let text = "";
    process.stdin.on("data", (d) => (text += d)).on("end", () => {
      const tree = JSON.parse(text.slice(text.indexOf("{")));
      const holds = (node, name) => (node.nodes || []).some((n) => n.label === name || holds(n, name));
      const out = [];
      for (const task of ["deploy", "deploy:prep"]) {
        const node = tree.nodes.find((n) => n.label === task);
        if (!node) out.push(`there is no gulp task ${task}`);
        else if (holds(node, "deploy:settings")) out.push(`gulp ${task} runs deploy:settings`);
      }
      console.log(out.join("\n"));
    });
  ')
if [ -n "$tasks" ]; then
  while IFS= read -r line; do fail "$line"; done <<< "$tasks"
fi

# 4. The settings file still has the lines that deploy:settings removes.
settings=scss/settings/_settings.scss
grep -q '^@use "sass:color";$' "$settings" || fail "$settings lacks @use \"sass:color\""
grep -q '^@include add-foundation-colors;$' "$settings" || fail "$settings lacks @include add-foundation-colors"
grep -q '^\$primary-color: null' "$settings" && fail "$settings sets \$primary-color to null"

# 5. The version bump reaches every file that names the version.
#    dist/ is rebuilt by the release, docs/ is an archive.
version=$(node -p 'require("./package.json").version')
versioned=$(node -p 'require("./gulp/config.js").VERSIONED_FILES.join("\n")')
while IFS= read -r file; do
  [ -z "$file" ] && continue
  echo "$versioned" | grep -qxF "$file" || fail "$file names version $version but is not in VERSIONED_FILES"
done < <(git grep -lF "$version" -- . ':!dist' ':!docs' ':!yarn.lock')

# 6. The build tools require only packages that package.json names.
missing=$(node -e '
  const { builtinModules } = require("module");
  const { execSync } = require("child_process");
  const { readFileSync } = require("fs");
  const pkg = require("./package.json");
  const named = new Set(Object.keys({ ...pkg.devDependencies, ...pkg.peerDependencies, ...pkg.dependencies }));
  const files = execSync("git ls-files gulpfile.js gulp rollup.config.js customizer .husky")
    .toString().split("\n").filter((f) => f.endsWith(".js"));
  const out = [];
  for (const file of files) {
    for (const [, name] of readFileSync(file, "utf8").matchAll(/require\(\s*["\x27]([^."\x27][^"\x27]*)["\x27]\s*\)/g)) {
      const parts = name.split("/");
      const mod = name.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
      if (mod.startsWith("node:") || builtinModules.includes(mod) || named.has(mod)) continue;
      out.push(`${file} requires ${mod}, which package.json does not name`);
    }
  }
  console.log([...new Set(out)].join("\n"));
')
if [ -n "$missing" ]; then
  while IFS= read -r line; do fail "$line"; done <<< "$missing"
fi

if [ "$failed" -eq 0 ]; then
  echo "OK: the package, the deploy task and the build tools are ready for a release"
fi
exit "$failed"
