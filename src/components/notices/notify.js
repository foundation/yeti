// Notices: the module behind the .notices region. It opens the region on
// load, so the live region is there before the first message arrives and
// any message already in it (a server-rendered "Saved" after a redirect)
// shows. A click on a button with data-action="notify" clones the template
// its data-target names into the region. Whatever puts a message there, that
// click or a page's own script appending an .alert, the module hears it,
// dispatches yeti:notify on it, and when it carries data-timeout closes it
// after that many seconds. Delegated and observed, so it is safe on a page
// with no region and no buttons.
//
// Closing by hand stays with alert.js and its [data-close], so a page whose
// notices can be closed loads both modules.

// data-timeout is seconds. Anything that is not a positive number of them,
// including no attribute at all, is no timeout: the notice stays until it is
// closed by hand.
function parseTimeout(raw) {
	if (raw === undefined || raw === null || String(raw).trim() === '') return null;
	const seconds = Number(raw);
	return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null;
}

// A notice's clock: the milliseconds it has left, and when it last started
// counting them down, or null while it stands still. Each step returns a new
// clock rather than changing the one it was given.
function startClock(ms, now) {
	return { left: ms, since: now };
}

function pauseClock(clock, now) {
	if (clock.since === null) return clock;
	return { left: Math.max(0, clock.left - (now - clock.since)), since: null };
}

function resumeClock(clock, now) {
	if (clock.since !== null) return clock;
	return { left: clock.left, since: now };
}

function msLeft(clock, now) {
	return Math.max(0, clock.since === null ? clock.left : clock.left - (now - clock.since));
}

// The one decision. A notice counts down only while nobody is pointing at
// it, nobody is in it, and the page can be seen.
function shouldRun({ hovered, focused, hidden }) {
	return !hovered && !focused && !hidden;
}

const regions = '.notices';
// A notice holding one of these ignores its timeout: a control must not
// vanish while someone reaches for it. The close button is the exception,
// since closing is what the timeout would do anyway.
const controls = 'a[href], button:not([data-close]), input, select, textarea, [tabindex]';
// Each timed notice still in the page, with its clock, its pending timer and
// what is holding it open. A notice leaves this map when it closes, by its
// timer or by hand.
const timed = new Map();
const watched = new WeakSet();

// Starts, or stops, a notice's timer to match what shouldRun says now. The
// clock is always paused or resumed first, so the time left is right
// whichever way it goes.
const update = (alert) => {
	const state = timed.get(alert);
	if (!state) return;
	const now = performance.now();
	clearTimeout(state.timer);
	if (shouldRun({ hovered: state.hovered, focused: state.focused, hidden: document.hidden })) {
		state.clock = resumeClock(state.clock, now);
		state.timer = setTimeout(() => expire(alert), msLeft(state.clock, now));
	} else {
		state.clock = pauseClock(state.clock, now);
	}
};

// The same close as alert.js's: a fade over the fast duration, which reduced
// motion collapses, then yeti:close while the notice is still in the page,
// then its removal. alert.js's care for focus does not apply: a notice with
// focus inside it never runs out.
const expire = (alert) => {
	timed.delete(alert);
	if (!alert.isConnected) return;
	const duration = parseFloat(getComputedStyle(alert).getPropertyValue('--yeti-duration-fast')) || 0;
	alert.animate([{ opacity: 1 }, { opacity: 0 }], { duration, fill: 'forwards' }).finished.then(() => {
		if (!alert.isConnected) return;
		alert.dispatchEvent(new CustomEvent('yeti:close', { bubbles: true, composed: true }));
		alert.remove();
	});
};

// Pointer and focus are tracked on the notice itself. focusout names where
// focus went, so a move from one part of the notice to another keeps it held.
const hold = (alert, key, value) => {
	const state = timed.get(alert);
	if (!state || state[key] === value) return;
	state[key] = value;
	update(alert);
};
const listen = (alert) => {
	alert.addEventListener('pointerenter', () => hold(alert, 'hovered', true));
	alert.addEventListener('pointerleave', () => hold(alert, 'hovered', false));
	alert.addEventListener('focusin', () => hold(alert, 'focused', true));
	alert.addEventListener('focusout', (event) => hold(alert, 'focused', alert.contains(event.relatedTarget)));
};

// A message is in the region: report it, and give it a clock when it asks
// for one and holds nothing to reach for. It may have arrived under the
// pointer or with focus already in it, so both start from what is true now.
const arrive = (alert) => {
	alert.dispatchEvent(new CustomEvent('yeti:notify', { bubbles: true, composed: true }));
	const ms = parseTimeout(alert.dataset.timeout);
	if (ms === null || timed.has(alert) || alert.querySelector(controls)) return;
	timed.set(alert, {
		clock: startClock(ms, performance.now()),
		timer: undefined,
		hovered: alert.matches(':hover'),
		focused: alert.contains(document.activeElement),
	});
	listen(alert);
	update(alert);
};

// Newest last, in both placements, and a stack taller than the screen
// scrolls from its top, so without this the message that just arrived would
// be the one out of sight.
const reveal = (region) => {
	region.scrollTop = region.scrollHeight;
};

// Opens a region and watches it, once each.
const watch = (region) => {
	if (region.hasAttribute('popover') && !region.matches(':popover-open')) region.showPopover();
	if (watched.has(region)) return;
	watched.add(region);
	new MutationObserver((records) => {
		let added = false;
		for (const record of records) {
			for (const node of record.addedNodes) {
				if (node.nodeType === 1 && node.matches('.alert')) {
					arrive(node);
					added = true;
				}
			}
			// Closed by hand: its timer has nothing left to close.
			for (const node of record.removedNodes) {
				const state = timed.get(node);
				if (state) {
					clearTimeout(state.timer);
					timed.delete(node);
				}
			}
		}
		if (added) reveal(region);
	}).observe(region, { childList: true });
	for (const alert of region.querySelectorAll(':scope > .alert')) arrive(alert);
	reveal(region);
};

const start = () => {
	for (const region of document.querySelectorAll(regions)) watch(region);
	// A region that arrives after load, in a fragment or a whole body swapped
	// in without a reload, opens and has its notices timed as one does at load.
	// A notice raised into a region is an added node too, and is not a region.
	new MutationObserver((records) => {
		for (const record of records) for (const node of record.addedNodes) {
			if (node.nodeType !== Node.ELEMENT_NODE) continue;
			if (node.matches(regions)) watch(node);
			for (const region of node.querySelectorAll(regions)) watch(region);
		}
	}).observe(document.documentElement, { childList: true, subtree: true });
};

// A module runs once the document is parsed, so this is usually at once.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();

document.addEventListener('click', (event) => {
	const button = event.target?.closest?.('button[data-action="notify"]');
	// A disabled button never gets the click. One marked aria-disabled does,
	// and the button's own docs promise that it ignores presses.
	if (!button || button.getAttribute('aria-disabled') === 'true') return;
	const template = button.ownerDocument.getElementById(button.dataset.target);
	const region = button.ownerDocument.querySelector(regions);
	// A data-target that names no template, or a page with no region, is a
	// notice with nowhere to come from or to go: nothing happens.
	if (!(template instanceof HTMLTemplateElement) || !region) return;
	watch(region);
	region.append(template.content.cloneNode(true));
});

// A hidden page holds every timer; a page seen again lets them run.
document.addEventListener('visibilitychange', () => {
	for (const alert of timed.keys()) update(alert);
});
