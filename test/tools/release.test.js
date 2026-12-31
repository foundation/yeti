import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { stampChangelog, stampVersion, stampLockVersion, checkGitState, CHECKS, runChecks } from '../../bin/release.js';
import { makeTree, REPO_ROOT } from './helpers.js';

test('stampVersion replaces only the version and keeps two-space formatting', () => {
	const input = '{\n  "name": "@foundation/yeti",\n  "version": "7.0.0-alpha.0",\n  "license": "MIT"\n}\n';
	assert.equal(stampVersion(input, '7.0.0-beta.1'), '{\n  "name": "@foundation/yeti",\n  "version": "7.0.0-beta.1",\n  "license": "MIT"\n}\n');
});

test('stampVersion rejects malformed versions', () => {
	assert.throws(() => stampVersion('{"version":"1.0.0"}', 'v7'), /invalid version "v7"/);
	assert.throws(() => stampVersion('{"version":"1.0.0"}', '7.0'), /invalid version "7.0"/);
});

test('checkGitState requires a clean tree on a release/* branch', () => {
	const root = makeTree({ 'a.txt': 'a\n' });
	const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
	git('init', '-q', '-b', 'develop');
	git('-c', 'user.email=t@example.com', '-c', 'user.name=t', 'add', '.');
	git('-c', 'user.email=t@example.com', '-c', 'user.name=t', 'commit', '-q', '-m', 'init');
	assert.deepEqual(checkGitState(root), ['must run on a release/* branch (on develop)']);
	git('checkout', '-q', '-b', 'release/7.0.0');
	assert.deepEqual(checkGitState(root), []);
	fs.writeFileSync(path.join(root, 'a.txt'), 'changed\n');
	assert.deepEqual(checkGitState(root), ['working tree is not clean']);
});

test('stampLockVersion sets the root version and the root package entry, and nothing else', () => {
	const lock = { name: '@foundation/yeti', version: '7.0.0-alpha.3', lockfileVersion: 3, packages: { '': { name: '@foundation/yeti', version: '7.0.0-alpha.3' }, 'node_modules/x': { version: '7.0.0-alpha.3' } } };
	const out = JSON.parse(stampLockVersion(JSON.stringify(lock, null, 2), '7.0.0-alpha.4'));
	assert.equal(out.version, '7.0.0-alpha.4');
	assert.equal(out.packages[''].version, '7.0.0-alpha.4');
	assert.equal(out.packages['node_modules/x'].version, '7.0.0-alpha.3');
});

test('stampLockVersion keeps two-space formatting and the trailing newline', () => {
	const input = '{\n  "name": "@foundation/yeti",\n  "version": "1.0.0",\n  "packages": {\n    "": {\n      "version": "1.0.0"\n    }\n  }\n}\n';
	assert.equal(stampLockVersion(input, '1.0.1'), input.replaceAll('1.0.0', '1.0.1'));
});

test('stampLockVersion rejects malformed versions', () => {
	assert.throws(() => stampLockVersion('{"version":"1.0.0"}', 'v7'), /invalid version "v7"/);
});

test('CHECKS runs validate, the tool tests, the browser suite and the screenshots, in that order', () => {
	assert.deepEqual(CHECKS.map((c) => c.name), ['validate', 'test:tools', 'test:browser', 'test:screenshots']);
	for (const c of CHECKS) assert.deepEqual(c.command.slice(0, 2), ['npm', 'run']);
});

test('runChecks returns null when every check passes', () => {
	const ran = [];
	const allGood = (command) => { ran.push(command[2]); return 0; };
	assert.equal(runChecks('/repo', allGood), null);
	assert.deepEqual(ran, ['validate', 'test:tools', 'test:browser', 'test:screenshots']);
});

test("runChecks returns the first failing check's name", () => {
	const secondFails = (command) => (command[2] === 'test:tools' ? 1 : 0);
	assert.equal(runChecks('/repo', secondFails), 'test:tools');
});

test('runChecks stops at the first failure and does not run what follows', () => {
	const ran = [];
	const firstFails = (command) => { ran.push(command[2]); return command[2] === 'validate' ? 1 : 0; };
	runChecks('/repo', firstFails);
	assert.deepEqual(ran, ['validate']);
});

// The changelog: what a release moves from "Unreleased" to its own heading.
const LOG = '# Changelog\n\nIntro.\n\n## Unreleased\n\n### Added\n\n- **A thing.** Why.\n\n## 7.0.0-alpha.4 (2026-12-01)\n\n### Fixed\n\n- Older.\n';

test('stampChangelog gives what was unreleased the version and the date, and opens an empty Unreleased above it', () => {
	const out = stampChangelog(LOG, '7.0.0-alpha.5', '2026-12-31');
	assert.equal(out, '# Changelog\n\nIntro.\n\n## Unreleased\n\n## 7.0.0-alpha.5 (2026-12-31)\n\n### Added\n\n- **A thing.** Why.\n\n## 7.0.0-alpha.4 (2026-12-01)\n\n### Fixed\n\n- Older.\n');
});

test('stampChangelog refuses a release with nothing written under Unreleased', () => {
	const empty = LOG.replace('### Added\n\n- **A thing.** Why.\n\n', '');
	assert.throws(() => stampChangelog(empty, '7.0.0-alpha.5', '2026-12-31'), /nothing under "Unreleased"/);
	// Headings alone are not an entry.
	assert.throws(() => stampChangelog(LOG.replace('- **A thing.** Why.\n\n', ''), '7.0.0-alpha.5', '2026-12-31'), /nothing under "Unreleased"/);
});

test('stampChangelog refuses a changelog with no Unreleased section, and a version it already holds', () => {
	assert.throws(() => stampChangelog('# Changelog\n\n## 7.0.0-alpha.4 (2026-12-01)\n\n- Older.\n', '7.0.0-alpha.5', '2026-12-31'), /no "## Unreleased" section/);
	assert.throws(() => stampChangelog(LOG, '7.0.0-alpha.4', '2026-12-31'), /already has a section for 7\.0\.0-alpha\.4/);
});

test('stampChangelog rejects a malformed version or date', () => {
	assert.throws(() => stampChangelog(LOG, 'next', '2026-12-31'), /invalid version/);
	assert.throws(() => stampChangelog(LOG, '7.0.0-alpha.5', 'today'), /invalid date/);
});

test('the changelog in the repository opens with Unreleased and has a section for the version in package.json', () => {
	const log = fs.readFileSync(path.join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
	const { version, files } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
	const headings = [...log.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
	assert.equal(headings[0], 'Unreleased');
	assert.ok(headings.some((h) => h.startsWith(`${version} (`)), `no section for ${version}`);
	assert.ok(files.includes('CHANGELOG.md'), 'the package ships the changelog');
});
