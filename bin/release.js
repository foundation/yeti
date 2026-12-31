#!/usr/bin/env node
// Release preparation. Stamps the version, gives the changelog's unreleased
// entries that version, builds dist/, regenerates docs/, and zips dist/. It never commits, tags, or publishes; those stay manual
// steps so a human reviews the diff first. A release merges back into
// develop, never master, which still holds Foundation 6, so git flow's own
// finish must not be used. Runs validate, both test suites and the
// screenshots first, so a red tree cannot be released.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from './build.js';
import { generateDocs } from './gen-docs.js';
import { formatError } from './validate.js';

export const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export function stampVersion(packageJsonText, version) {
	if (!VERSION_RE.test(version)) throw new Error(`invalid version "${version}"`);
	const pkg = JSON.parse(packageJsonText);
	pkg.version = version;
	return `${JSON.stringify(pkg, null, 2)}\n`;
}

// package-lock.json carries the version twice: at the top and on the root
// package entry. Dependencies keep theirs.
export function stampLockVersion(lockText, version) {
	if (!VERSION_RE.test(version)) throw new Error(`invalid version "${version}"`);
	const lock = JSON.parse(lockText);
	lock.version = version;
	if (lock.packages?.['']) lock.packages[''].version = version;
	return `${JSON.stringify(lock, null, 2)}\n`;
}

/**
 * Moves what is written under "## Unreleased" to a heading for this release,
 * and leaves an empty Unreleased above it for what comes next. A release with
 * nothing there is refused: the changelog is how somebody who started on an
 * alpha learns what moved, and an empty entry tells them nothing did.
 */
export function stampChangelog(text, version, date) {
	if (!VERSION_RE.test(version)) throw new Error(`invalid version "${version}"`);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`invalid date "${date}"`);
	const heading = /^## Unreleased[ \t]*\n/m.exec(text);
	if (!heading) throw new Error('CHANGELOG.md has no "## Unreleased" section');
	if (text.split('\n').some((line) => line === `## ${version}` || line.startsWith(`## ${version} `))) throw new Error(`CHANGELOG.md already has a section for ${version}`);
	const start = heading.index + heading[0].length;
	const next = text.slice(start).search(/^## /m);
	const end = next === -1 ? text.length : start + next;
	const entries = text.slice(start, end);
	if (!/^[-*] /m.test(entries)) throw new Error('nothing under "Unreleased" in CHANGELOG.md; write what this release changes first');
	return `${text.slice(0, start)}\n## ${version} (${date})\n${entries}${text.slice(end)}`;
}

export function checkGitState(root) {
	const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
	const problems = [];
	if (git('status', '--porcelain')) problems.push('working tree is not clean');
	const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
	if (!branch.startsWith('release/')) problems.push(`must run on a release/* branch (on ${branch})`);
	return problems;
}

// The checks a release runs before it stamps anything, in order, so a release
// cannot be cut from a red tree. There is no flag to skip them: the one
// mistake a script can prevent outright is this one.
export const CHECKS = [
	{ name: 'validate', command: ['npm', 'run', 'validate'] },
	{ name: 'test:tools', command: ['npm', 'run', 'test:tools'] },
	{ name: 'test:browser', command: ['npm', 'run', 'test:browser'] },
	{ name: 'test:screenshots', command: ['npm', 'run', 'test:screenshots'] },
];

const defaultRunner = (command, cwd) => spawnSync(command[0], command.slice(1), { cwd, stdio: 'inherit' }).status ?? 1;

/** Runs each check with the runner; returns the first failing check's name, or null. */
export function runChecks(root, runner = defaultRunner) {
	for (const check of CHECKS) {
		if (runner(check.command, root) !== 0) return check.name;
	}
	return null;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
	const root = process.cwd();
	const version = process.argv[2];
	if (!version) {
		console.error('usage: node bin/release.js <version>');
		process.exit(2);
	}
	let problems;
	try {
		problems = checkGitState(root);
	} catch (e) {
		console.error(`release: ${e.message}`);
		process.exit(1);
	}
	for (const p of problems) console.error(`release: ${p}`);
	if (problems.length) process.exit(1);

	// Before the checks, which take minutes: a changelog that is not ready
	// stops the release at once. It is written with the version, below.
	const logPath = path.join(root, 'CHANGELOG.md');
	let changelog;
	try {
		changelog = stampChangelog(fs.readFileSync(logPath, 'utf8'), version, new Date().toLocaleDateString('en-CA'));
	} catch (e) {
		console.error(`release: ${e.message}`);
		process.exit(1);
	}

	console.log('release: running the checks first');
	const failed = runChecks(root);
	if (failed) {
		console.error(`release: ${failed} failed; nothing stamped`);
		process.exit(1);
	}

	const pkgPath = path.join(root, 'package.json');
	fs.writeFileSync(pkgPath, stampVersion(fs.readFileSync(pkgPath, 'utf8'), version));
	const lockPath = path.join(root, 'package-lock.json');
	fs.writeFileSync(lockPath, stampLockVersion(fs.readFileSync(lockPath, 'utf8'), version));
	fs.writeFileSync(logPath, changelog);

	const built = build({ root });
	for (const e of built.errors) console.error(formatError(root, e));
	if (built.errors.length) process.exit(1);

	const docs = generateDocs({ root });
	for (const e of docs.errors) console.error(formatError(root, e));
	if (docs.errors.length) process.exit(1);

	const zip = `yeti-${version}.zip`;
	fs.rmSync(path.join(root, zip), { force: true });
	try {
		execFileSync('zip', ['-qr', zip, 'dist'], { cwd: root });
	} catch (e) {
		console.error(`release: ${e.message}`);
		process.exit(1);
	}

	console.log(`release: ${version} stamped, dist/ built, ${docs.written.length} docs written, ${zip} created`);
	console.log('release: nothing committed. Review the diff, commit, publish, then merge into develop. Never merge into master or run git flow release finish: master is Foundation 6.');
}
