# Releasing Foundation for Sites 6

Version 6 is released from the `v6` branch. 6.10.0 is the last planned release. A later release is a security fix.

`bin/release.sh` does the checks and the build. You do the steps that publish something: the commit, the tag, the push, npm and the GitHub release.

## 1. Before you start

- Every change for the release is committed and pushed to `v6`, and CI has passed on that commit.
- The release notes are written. The notes of the last release show the layout: `gh release view v6.9.0`.
- Node 22, 24 or 26 and Yarn 1.22 are in use. In this folder plain `yarn` is Yarn 1.22.
- The display is on. The browser tests fail on a Mac with the display off.

## 2. Prepare

```bash
bash bin/release.sh 6.10.0
```

Write all three numbers of the version. A release candidate is `6.10.1-rc.1`.

The script stops at the first problem and says what it is. In this order it:

1. checks that you are on `v6`, that the tree has no changes, that `v6` is level with `origin/v6`, and that the tag is free
2. asks GitHub whether CI passed on this commit (`--no-ci` leaves this out)
3. runs `bin/check-release.sh`, `bin/check-links.sh` and `bin/check-no-docs.sh`
4. runs `yarn test`
5. prints the summary of `yarn audit`, for your information: the package has no runtime dependencies
6. puts the version into every file that names it and builds `dist/` again (`gulp deploy:prep`)
7. checks that no versioned file and no file in `dist/` still names the old version, and checks the npm package again
8. builds the download ZIP: `.customizer/Foundation-Sites-CSS.zip`

It commits nothing. If the build fails after the version was written, put the tree back and run it again:

```bash
git restore . && git clean -fdq dist
```

## 3. Read the diff

```bash
git diff --stat -- . ':!dist'
git diff -- . ':!dist'
```

Outside `dist/`, seven files change, and each only in its version: `package.json`, `bower.json`, `package.js`, `package.nuspec` (also its release notes link), `meteor-README.md`, `js/foundation.core.js` and `scss/foundation.scss`.

The settings file `scss/settings/_settings.scss` does not change. It is written by hand now. After a change to the Sass variables, `npx gulp deploy:settings` writes it again, and the note above that task in `gulp/tasks/deploy.js` lists the three corrections its output needs.

## 4. Commit, tag and push

```bash
git commit -am "chore: bump to version 6.10.0"
git tag -a v6.10.0 -m "v6.10.0"
git push origin v6 --follow-tags
```

The tag has to be an annotated one (`-a`): `--follow-tags` does not push a lightweight tag. `yarn deploy` does the version, the build and these three commands in one go, without the checks.

## 5. Publish

```bash
npm publish --dry-run
npm publish
```

Look at the file list of the dry run first: about 341 files, from `dist`, `js`, `scss`, `_vendor` and `assets`. A release candidate gets `--tag beta`, so that it does not become `latest`.

```bash
gh release create v6.10.0 --title "Foundation v6.10.0 Release" --notes-file <your notes>
```

Packagist and Bower read the new tag on their own. Check after a few minutes that Packagist shows the version, for both package names:

- https://packagist.org/packages/foundation/foundation-sites
- https://packagist.org/packages/zurb/foundation

## 6. After the publish

- **Download ZIP.** The "Download Foundation" button on the installation page of the docs goes to `https://static.foundationcss.com/sites-css-latest`, which redirects to a ZIP file in storage. Replace that file with `.customizer/Foundation-Sites-CSS.zip`.
- **Website.** The docs at foundationcss.com/f6 hold a copy of the framework for their examples, and the installation page names the version in its CDN links. In the website repository, follow "After the 6.10.0 release" in `bin/f6/README.md`, then check that the CDN links on the live installation page answer.
- **Security fix.** Set the fixed version on the GitHub security advisory, so that scanners stop reporting it.
- **Announcement.** For 6.10.0: a comment on the pinned issue "Foundation for Sites is becoming Yeti".

## No longer part of a release

- **`git flow release` and the merge into `master`.** Version 6 has one branch. Do not merge `v6` into `master` or `develop`: `develop` is Yeti.
- **Deploying the docs.** The docs build is gone from this repository. The docs are pages of the website, and `docs/` is an archive of their source.
- **The CodePen link in the issue templates.** GitHub reads the templates from the default branch, which is Yeti.

## Places that no longer get a release

These carried a release in the past. They get none from 6.10.0 on, and the steps above do not update them.

| Place | State on 2027-01-01 |
| --- | --- |
| `foundation-sites-template`, `foundation-zurb-template` | Archived. They hold a copy of the settings file of 6.9.0 |
| `foundation-rails` gem | Archived. The last gem is 6.9.0.0 |
| NuGet `foundation-sites` | The last package is 6.5.3 |
| Meteor `foundation:foundation-sites` | Not published any more |

`package.nuspec`, `package.js` and `meteor-README.md` still get the version, so that they do not contradict `package.json`.
