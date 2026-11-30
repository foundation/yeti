import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// notify.js is a plain script that wires itself to the page as it loads, so
// it runs here against a page that ignores listeners and is still loading;
// its top-level functions are then globals of the context.
const source = readFileSync(new URL('../../src/components/notices/notify.js', import.meta.url), 'utf8');
const context = vm.createContext({ document: { addEventListener() {}, readyState: 'loading' } });
vm.runInContext(source, context);
const { parseTimeout, startClock, pauseClock, resumeClock, msLeft, shouldRun } = context;

test('data-timeout is seconds, read as milliseconds', () => {
	assert.equal(parseTimeout('6'), 6000);
	assert.equal(parseTimeout('0.5'), 500);
});

test('a missing, empty, non-numeric, zero or negative data-timeout is no timeout', () => {
	for (const raw of [undefined, '', 'abc', '0', '-2']) assert.equal(parseTimeout(raw), null, `for ${raw}`);
});

test('a clock counts down while it runs and stands still while it is paused', () => {
	let clock = startClock(6000, 0);
	assert.equal(msLeft(clock, 2000), 4000);
	clock = pauseClock(clock, 2000);
	assert.equal(msLeft(clock, 9000), 4000);
	clock = resumeClock(clock, 9000);
	assert.equal(msLeft(clock, 12000), 1000);
	assert.equal(msLeft(clock, 20000), 0);
});

test('pausing a paused clock and resuming a running one change nothing', () => {
	const paused = pauseClock(startClock(6000, 0), 2000);
	assert.deepEqual({ ...pauseClock(paused, 5000) }, { ...paused });
	const running = resumeClock(paused, 9000);
	assert.deepEqual({ ...resumeClock(running, 11000) }, { ...running });
	assert.equal(msLeft(resumeClock(running, 11000), 12000), 1000);
});

test('the timer runs only while the notice is not hovered, not focused and the page is not hidden', () => {
	assert.equal(shouldRun({ hovered: false, focused: false, hidden: false }), true);
	for (const hovered of [false, true]) {
		for (const focused of [false, true]) {
			for (const hidden of [false, true]) {
				if (!hovered && !focused && !hidden) continue;
				assert.equal(shouldRun({ hovered, focused, hidden }), false, JSON.stringify({ hovered, focused, hidden }));
			}
		}
	}
});
