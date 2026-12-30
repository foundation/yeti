import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// scheme.js is a plain script that wires itself to the page as it loads, so
// it runs here against a page with nothing stored, a light system and no
// buttons, which ignores every listener; its top-level functions are then
// globals of the context.
const source = readFileSync(new URL('../../src/components/button/scheme.js', import.meta.url), 'utf8');
const context = vm.createContext({
	document: { addEventListener() {}, readyState: 'loading', querySelectorAll: () => [], documentElement: { dataset: {}, removeAttribute() {}, dispatchEvent() {} } },
	matchMedia: () => ({ matches: false, addEventListener() {} }),
	localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
	addEventListener() {},
	MutationObserver: class { observe() {} },
});
vm.runInContext(source, context);
const { validScheme, showingScheme, flipScheme } = context;

test('only light and dark are schemes', () => {
	assert.equal(validScheme('light'), 'light');
	assert.equal(validScheme('dark'), 'dark');
	for (const value of [null, undefined, '', 'Dark', 'auto', 'light dark', 1]) assert.equal(validScheme(value), null, `for ${value}`);
});

test('the page shows the override when there is one, else the system', () => {
	assert.equal(showingScheme(null, 'dark'), 'dark');
	assert.equal(showingScheme('light', 'dark'), 'light');
});

test('a flip lands on the other scheme, and is auto when that is what the system shows', () => {
	assert.deepEqual({ ...flipScheme('light', 'light') }, { scheme: 'dark', auto: false });
	assert.deepEqual({ ...flipScheme('dark', 'light') }, { scheme: 'light', auto: true });
	assert.deepEqual({ ...flipScheme('dark', 'dark') }, { scheme: 'light', auto: false });
	assert.deepEqual({ ...flipScheme('light', 'dark') }, { scheme: 'dark', auto: true });
});

// The line a page puts in its head so a stored choice is applied before the
// first paint. It is written out in two places a person copies it from, and
// a copy that has drifted from the key the module stores under does nothing.
const HEAD_LINE = "<script>try{const s=localStorage.getItem('yeti-scheme');if(s)document.documentElement.dataset.scheme=s}catch{}</script>";

test('the starter page and the button docs carry the same head line', () => {
	for (const file of ['src/starter/index.html', 'src/components/button/docs.md']) {
		const text = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
		assert.ok(text.includes(HEAD_LINE), `${file} does not carry the head line`);
	}
});

test('the head line reads the key the module stores under', () => {
	assert.match(source, /const KEY = 'yeti-scheme';/);
});

// The generated events table and the shipped manifest say what an event
// carries from this field alone; without it they say "none".
test('the manifest says what yeti:scheme carries', () => {
	const manifest = JSON.parse(readFileSync(new URL('../../src/components/button/manifest.json', import.meta.url), 'utf8'));
	const event = manifest.js.flatMap((module) => module.events).find((e) => e.name === 'yeti:scheme');
	assert.equal(event.detail, '{ scheme, auto }');
	assert.match(source, /detail: \{ scheme: showing\(\), auto: override\(\) === null \}/);
});
