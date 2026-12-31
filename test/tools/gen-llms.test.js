import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { renderCompact, renderFull, renderAgents, GUIDES } from '../../bin/gen-llms.js';
import { REPO_ROOT } from './helpers.js';

const pkg = { name: '@foundation/yeti', version: '7.0.0-beta.0', homepage: 'https://foundationcss.com/yeti/' };
const merged = {
	rail: {
		name: 'rail', kind: 'layout', class: 'rail', description: 'A horizontal rail of items with a shared gap.',
		attributes: [
			{ name: 'data-gap', type: 'enum', vocabulary: 'gap', values: ['s', 'm', 'l'], default: 'm', description: 'Gap between items.' },
			{ name: 'data-wrap', type: 'boolean', description: 'Allow items to wrap.' },
		],
		markers: [{ name: 'data-span', type: 'enum', values: ['1', '2'], on: '> *', description: 'Shares of the row.' }],
		classes: [], children: [{ selector: '> *', min: 1, max: null, description: 'The items.' }], tokens: [{ name: '--rail-gap', public: true, description: 'The gap.' }],
		a11y: { requiredAttributes: ['aria-label | aria-labelledby'], keyboard: [{ key: 'Tab', action: 'Moves between items.' }], notes: 'Give it a name.' },
		js: [{ module: 'rail.js', optional: true, events: [{ name: 'yeti:slide', detail: '{ index }', description: 'The rail moved.' }] }], support: { unguarded: ['flexbox'], guarded: [] }, since: '7.0.0', example: 'example.html',
	},
	pill: {
		name: 'pill', kind: 'component', class: 'pill', description: 'A pill.',
		attributes: [], markers: [], classes: [], children: [], tokens: [], a11y: { requiredAttributes: [], keyboard: [] }, js: null, support: { unguarded: [], guarded: [] }, since: '7.0.0', example: 'example.html',
	},
};
const tokens = [{ name: '--yeti-space-md', group: 'space', public: true, default: '1rem', description: 'Medium space.' }];
const docs = { rail: '## When to use it\n\nA row of things.\n' };

test('the compact file names every component once with its class, kind and attributes', () => {
	const out = renderCompact(merged, pkg);
	assert.equal(out.match(/^## rail /gm).length, 1);
	assert.equal(out.match(/^## pill /gm).length, 1);
	assert.ok(out.includes('## rail (layout, class="rail")'));
	assert.ok(out.includes('- data-gap: s | m (default) | l — Gap between items.'));
	assert.ok(out.includes('- data-wrap (boolean) — Allow items to wrap.'));
	assert.ok(out.includes('- data-span on > *: 1 | 2 — Shares of the row.'));
	assert.ok(out.includes('module: rail.js (optional)'));
	assert.ok(out.indexOf('## rail') < out.indexOf('## pill'), 'layouts come before components');
});

test('the compact file names each module and the events it dispatches', () => {
	const out = renderCompact(merged, pkg);
	assert.ok(out.includes('module: rail.js (optional)'));
	assert.ok(out.includes('- event yeti:slide with detail { index } — The rail moved.'));
});

test('the compact file opens with the framework name, version and the three-part model', () => {
	const out = renderCompact(merged, pkg);
	assert.ok(out.startsWith('# Yeti 7.0.0-beta.0\n'));
	assert.ok(out.includes('identity is a class'));
	assert.ok(!out.includes('When to use it'), 'no docs fragments in the compact file');
});

test('the full file adds the docs fragment, accessibility, children and the token catalogue', () => {
	const out = renderFull(merged, tokens, docs, pkg);
	assert.ok(out.includes('A row of things.'));
	assert.ok(out.includes('Required: aria-label | aria-labelledby'));
	assert.ok(out.includes('- Tab: Moves between items.'));
	assert.ok(out.includes('Give it a name.'));
	assert.ok(out.includes('- > *: at least 1. The items.'));
	assert.ok(out.includes('--yeti-space-md (space): 1rem — Medium space.'));
	assert.ok(out.includes('- --rail-gap — The gap.'));
});

test("the generated accessibility block is labelled apart from a fragment's own heading", () => {
	const out = renderFull(merged, tokens, docs, pkg);
	assert.ok(out.includes('Accessibility contract:'));
	assert.ok(!out.includes('\nAccessibility:\n'), 'a bare label reads as the fragment\'s own section');
});

test('every enumerated value appears and the default is marked exactly once per attribute', () => {
	const out = renderCompact(merged, pkg);
	const line = out.split('\n').find((l) => l.startsWith('- data-gap:'));
	for (const v of ['s', 'm', 'l']) assert.ok(line.includes(v));
	assert.equal((line.match(/\(default\)/g) || []).length, 1);
});

// A list that several attributes take is written once and named at each use:
// the 37 gap values, written out for every layout, were a tenth of the file.
const steps = ['none', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const enumAttr = (name, vocabulary, values, def) => ({ name, type: 'enum', vocabulary, values, default: def, description: `About ${name}.` });
const part = (name, attributes, markers = []) => ({ ...merged.pill, name, class: name, attributes, markers });
const sharing = {
	one: part('one', [enumAttr('data-gap', 'gap', steps, 'c'), enumAttr('data-align', 'align', ['start', 'end'], 'start'), enumAttr('data-paint', 'paint', [...steps, 'i', 'j'], undefined)]),
	two: part('two', [enumAttr('data-gap', 'gap', steps, undefined), enumAttr('data-align', 'align', ['start', 'end'], undefined)], [{ name: 'data-row-gap', type: 'enum', vocabulary: 'gap', values: steps, on: '> *', description: 'A row.' }]),
};

test('a long list that several attributes take is written once and named at each use', () => {
	for (const out of [renderCompact(sharing, pkg), renderFull(sharing, [], {}, pkg)]) {
		assert.equal(out.split('none | a | b | c | d | e | f | g | h').length - 1, 2, 'once for gap, and once inside the longer paint list');
		assert.ok(out.includes('- <gap>: none | a | b | c | d | e | f | g | h\n'));
		assert.ok(out.includes('- data-gap: <gap> (default c) — About data-gap.'));
		assert.ok(out.includes('- data-gap: <gap> — About data-gap.'));
		assert.ok(out.includes('- data-row-gap on > *: <gap> — A row.'));
		assert.ok(out.indexOf('## Value lists') < out.indexOf('## one '), 'the lists come before the first component');
		assert.ok(out.indexOf('## Value lists') > out.indexOf('## Before you write CSS'));
	}
});

test('a short list, and a long one only one attribute takes, stay written out where they are used', () => {
	const out = renderCompact(sharing, pkg);
	assert.equal(out.match(/- data-align: start/g).length, 2);
	assert.ok(out.includes('- data-align: start (default) | end — About data-align.'));
	assert.ok(out.includes('- data-paint: none | a | b | c | d | e | f | g | h | i | j — About data-paint.'));
	assert.ok(!out.includes('<align>'));
	assert.ok(!out.includes('<paint>'));
});

test('a file with no shared list has no value lists section', () => {
	assert.ok(!renderCompact(merged, pkg).includes('## Value lists'));
});

test('two attributes that name one vocabulary but take different values are both written out', () => {
	const odd = { one: part('one', [enumAttr('data-gap', 'gap', steps, 'c')]), two: part('two', [enumAttr('data-gap', 'gap', [...steps, 'z'], 'c')]) };
	const out = renderCompact(odd, pkg);
	assert.ok(!out.includes('<gap>'));
	assert.ok(out.includes('| h | z — About data-gap.'));
});

test('the real file names the gap list once', () => {
	const out = fs.readFileSync(path.join(REPO_ROOT, 'docs', 'llms.txt'), 'utf8');
	assert.equal(out.split('xs-sm | xs-md | xs-lg').length - 1, 2, 'the gap list, and the fit list that starts the same way');
	assert.ok(out.length < 72000, `llms.txt is ${out.length} characters`);
});

// Measured in Chromium against dist/yeti.css: a stack's rows are 18px apart
// with no data-gap, 24px with "lg" and 0 with "medium"; a button's fill is
// transparent with data-variant="blue". The default is written for an element
// with no attribute, so a wrong value loses it too.
test('the preamble says what a value outside its list does: no rule matches and the default is lost too', () => {
	const out = renderCompact(merged, pkg);
	assert.ok(out.includes('the default does not apply either'));
	assert.ok(!out.includes('so the default shows'));
});

test('the preamble does not send an agent to a file the package does not hold', () => {
	const out = renderCompact(merged, pkg);
	assert.ok(!out.includes('node bin/validate-html.js'));
	assert.ok(out.includes('dist/yeti.manifest.json'));
});

test('the preamble says what an agent gets wrong without it', () => {
	for (const out of [renderCompact(merged, pkg), renderFull(merged, tokens, docs, pkg)]) {
		assert.ok(out.includes('Never set or read `--_yeti-*`'), 'private tokens');
		assert.ok(out.includes('color-scheme: dark'), 'a dark region');
		assert.ok(out.includes('--yeti-link-color'), 'link color');
		assert.ok(out.includes('`@layer yeti.theme`'), 'where a rule goes');
	}
});

test('the compact file lists the children a component needs and every public token by name', () => {
	const out = renderCompact(merged, pkg, tokens);
	assert.ok(out.includes('- > *: at least 1. The items.'));
	assert.ok(out.includes('--yeti-space-md'));
});

test('the compact file links the guides and the full file carries them', () => {
	const guides = [{ name: 'color', title: 'Color', body: '---\ntitle: "Color"\n---\n\n# Color\n\nForce a scheme.\n' }];
	const compact = renderCompact(merged, pkg, tokens, guides);
	assert.ok(compact.includes('- Color: https://foundationcss.com/yeti/guides/color/'));
	const full = renderFull(merged, tokens, docs, pkg, guides);
	assert.ok(full.includes('## Guide: Color'));
	assert.ok(full.includes('Force a scheme.'));
	assert.ok(!full.includes('title: "Color"'), 'front matter is dropped');
});

test('the compact file gives the address of the full file at its own version', () => {
	assert.ok(renderCompact(merged, pkg).includes('https://cdn.jsdelivr.net/npm/@foundation/yeti@7.0.0-beta.0/dist/llms-full.txt'));
});

// writeLlms skips a listed guide whose source is missing without a word, so a
// misspelt name would drop that guide from llms-full.txt and nothing would say.
test('every guide the llms files carry has a source, and the navigation guide is one of them', () => {
	for (const [name] of GUIDES) assert.ok(fs.existsSync(path.join(REPO_ROOT, 'src/guides', `${name}.md`)), `src/guides/${name}.md is listed in GUIDES but does not exist`);
	assert.deepEqual(GUIDES.find(([name]) => name === 'navigation'), ['navigation', 'Navigation']);
});

// AGENTS.md: the agents guide as the package ships it. It is read as a file in
// node_modules, with no site around it, so the front matter goes and a link to
// another page becomes that page's address on the site.
const agentsGuide = '---\nraw: true\ntitle: "Guide for AI agents"\nnav_order: 14\n---\n\n# Yeti for AI agents\n\n<p class="lede">Read this first.</p>\n\nSee [theming](theming.md), [the scheme button](../button.md#switch-light-and-dark-mode), [the site](https://foundationcss.com/yeti/) and [below](#more).\n\n```html\n<a href="page.md">kept</a>\n```\n';

test('renderAgents drops the front matter and the lede markup', () => {
	const out = renderAgents(agentsGuide, pkg);
	assert.ok(out.startsWith('# Yeti for AI agents\n\nRead this first.\n'));
	assert.ok(!out.includes('nav_order'));
	assert.ok(!out.includes('<p'));
	assert.ok(out.endsWith('```\n'));
});

test('renderAgents turns a link to another page into its address on the site', () => {
	const out = renderAgents(agentsGuide, pkg);
	assert.ok(out.includes('[theming](https://foundationcss.com/yeti/guides/theming/)'));
	assert.ok(out.includes('[the scheme button](https://foundationcss.com/yeti/button/#switch-light-and-dark-mode)'));
	assert.ok(out.includes('[the site](https://foundationcss.com/yeti/)'));
	assert.ok(out.includes('[below](#more)'));
	assert.ok(out.includes('<a href="page.md">kept</a>'), 'markup inside a code block is left alone');
});

test('the agents guide names only files the package holds, and no relative link survives in AGENTS.md', () => {
	const guide = fs.readFileSync(path.join(REPO_ROOT, 'src/guides/agents.md'), 'utf8');
	const real = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
	const out = renderAgents(guide, real);
	assert.deepEqual([...out.matchAll(/\]\((?!https:\/\/|#)([^)]*)\)/g)].map((m) => m[1]), []);
	// What the build writes into dist/, by the names build.js and its generators give them.
	const held = new Set(['llms.txt', 'llms-full.txt', 'AGENTS.md', 'yeti.css', 'yeti.min.css', 'yeti.js', 'yeti.min.js', 'yeti.manifest.json', 'yeti.tokens.json', 'starter/index.html', 'starter/theme.css']);
	const named = [...out.matchAll(/`dist\/([A-Za-z0-9_./-]+)`/g)].map((m) => m[1]);
	assert.ok(named.length >= 4, 'the guide points at the lists in the package');
	for (const name of named) assert.ok(held.has(name), `dist/${name} is not a file the package holds`);
});
