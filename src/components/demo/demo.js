// Demo frames. A framed demo carries its example twice, once escaped into the
// iframe's srcdoc and once as code under the box, and an author writing one
// by hand has to keep the two in step. The docs generator does that for the
// site; this module does it for everyone else: the author writes the code
// once, in the pre, and the frame is built from it. Without the module the
// code still shows and the box stays empty, so nothing depends on it.
//
// The framed document is a whole Yeti page: the host page's own Yeti
// stylesheet, found by its file name, yeti.css or yeti.min.css, with or
// without a cache key after it, unless the figure names another with
// data-stylesheet, and the Yeti modules, so an example that needs one has
// it: the bundle the host page loads itself, at the same address, or else
// yeti.js from the folder beside the stylesheet, yeti.min.js beside the
// minified one. A host page in someone else's colors points at a
// plain yeti.css that way; host yeti.js next to it.
//
// It also gives each box a grip on its end edge, a separator a mouse, a
// finger or the keyboard can move, because the browser's own resize corner
// is invisible in Safari and does nothing for touch or keys. Without the
// module the box keeps that native corner.
//
// A figure that carries data-scheme also gets a button in its bar that shows
// the framed page light or dark, that frame alone. Without the attribute
// there is no button and the frame is left to the browser.
// Safe on pages with no demo, and demos added later are filled as they land.

// The resize logic, kept apart from the page so a Node test can call it.
// Widths are CSS pixels of the box's content box, the size the width tokens
// and the stop label measure.

// A drag moves the box's end edge with the pointer: rightward in a
// left-to-right page, leftward in a right-to-left one, never past the box's
// own min and max.
function widthFromDrag(startPx, dx, rtl, minPx, maxPx) {
	return Math.min(maxPx, Math.max(minPx, startPx + (rtl ? -dx : dx)));
}

// A key steps to the next stop strictly beyond the current width, up
// (direction 1) or down (-1); past the last stop that fits, the box goes to
// its max or min. A width a hair off a stop counts as on it.
function stepWidth(currentPx, direction, stopsPx, minPx, maxPx) {
	const beyond = direction > 0
		? stopsPx.filter((stop) => stop > currentPx + 0.5)
		: stopsPx.filter((stop) => stop < currentPx - 0.5);
	const next = beyond.length ? (direction > 0 ? Math.min(...beyond) : Math.max(...beyond)) : (direction > 0 ? maxPx : minPx);
	return Math.min(maxPx, Math.max(minPx, next));
}

// The stop a width is at, named exactly as the bar's label names it: the
// largest stop at or below the width, and xs for anything below sm.
function stopName(px, stops) {
	const floor = stops.find((stop) => stop.name === 'sm')?.px ?? 0;
	let name = 'xs';
	for (const stop of stops) if (stop.px >= floor && px >= stop.px) name = stop.name;
	return name;
}

// The scheme logic, apart from the page for the same reason.

// What a figure's data-scheme may say: follow the host page, or show the
// frame light or dark. Anything else, absent included, is no switch at all.
function demoScheme(value) {
	return value === 'auto' || value === 'light' || value === 'dark' ? value : null;
}

// A press takes the other scheme. When that is what the host page shows
// anyway there is nothing left to override, and the frame follows again.
function flipDemoScheme(showing, host) {
	const scheme = showing === 'dark' ? 'light' : 'dark';
	return scheme === host ? 'auto' : scheme;
}

// A media query with its color-scheme test answered: the test for the wanted
// scheme becomes one that always holds and the other one that never does,
// and the rest of the query, a width or a media type, is left as written.
function forceMediaText(text, want) {
	return text.replace(/\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)/gi, (test, scheme) => (scheme.toLowerCase() === want ? '(min-width: 0px)' : '(not (min-width: 0px))'));
}

// Finding the host's stylesheet, apart from the page for the same reason.

// The file an address names, whatever follows the name: a site that busts
// its cache writes yeti.css?v=75f0c978.
function fileOf(href) {
	return URL.canParse(href) ? new URL(href).pathname.split('/').pop() : '';
}

// Yeti's stylesheet, as the package ships it: bundled, or minified.
function isYetiStylesheet(href) {
	const file = fileOf(href);
	return file === 'yeti.css' || file === 'yeti.min.css';
}

// Yeti's module bundle, by the same test.
function isYetiModules(href) {
	const file = fileOf(href);
	return file === 'yeti.js' || file === 'yeti.min.js';
}

// The module bundle to load beside a stylesheet: a page on the minified
// stylesheet has the minified modules next to it, and may have no others.
function modulesBeside(href) {
	return fileOf(href) === 'yeti.min.css' ? 'yeti.min.js' : 'yeti.js';
}

const hostStylesheet = () => [...document.querySelectorAll('link[rel="stylesheet"][href]')].find((link) => isYetiStylesheet(link.href))?.href;
// The bundle the host page loads itself, at the address it loads it from. A
// frame given that address gets the file the page runs; one given the bare
// name beside the stylesheet can get an older file out of a cache, when the
// page's own address carries a cache key.
const hostModules = () => [...document.querySelectorAll('script[src]')].find((script) => isYetiModules(script.src))?.src;
const stylesheetFor = (figure) => figure.dataset.stylesheet || hostStylesheet() || '';

function fill(figure) {
	const box = figure.querySelector(':scope > [data-preview]');
	const code = figure.querySelector(':scope > details > pre > code, :scope > details > pre');
	if (!box || !code) return;
	let frame = box.querySelector(':scope > iframe');
	// An empty box asks for its frame to be made; the marker's value names it.
	if (!frame && box.childElementCount === 0) {
		frame = document.createElement('iframe');
		frame.title = `${box.dataset.preview || 'Example'}, live`;
		box.append(frame);
	}
	// A frame the author already filled, with srcdoc or by pointing it at a
	// page with src, is left alone: the code under such a frame may be the
	// source its page was built from, not markup to show. So is a box
	// holding direct markup.
	if (!frame || frame.hasAttribute('srcdoc') || frame.hasAttribute('src')) return;
	const href = stylesheetFor(figure);
	if (!href) return;
	// Relative paths in the example resolve beside the stylesheet, as the
	// generator arranges, so a picture the docs host is found from any page.
	// The stylesheet may itself be a relative path, so it is resolved first.
	const address = new URL(href, document.baseURI).href;
	const base = new URL('.', address).href;
	// A figure that names its own stylesheet asked for another build of
	// Yeti, and gets the modules beside that one.
	const modules = (!figure.dataset.stylesheet && hostModules()) || `${base}${modulesBeside(address)}`;
	frame.srcdoc = `<base href="${base}"><link rel="stylesheet" href="${href}"><script type="module" src="${modules}"></script><body style="margin:0;padding:var(--yeti-space-md)">${code.textContent.trim()}`;
}

// The width stops, in rem: the width tokens' defaults, the same thresholds
// the bar's label flips at.
const stopsRem = [['3xs', 8], ['2xs', 12], ['xs', 16], ['sm', 24], ['md', 32], ['lg', 48], ['xl', 64], ['2xl', 80]];
const stops = () => {
	const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
	return stopsRem.map(([name, size]) => ({ name, px: size * rem }));
};
// The box is content-box, so its computed inline size is the content width.
const contentWidth = (box) => parseFloat(getComputedStyle(box).inlineSize);
// The box's own min and max, read by asking for nothing and for everything,
// so they are whatever the stylesheet says, caps and container included.
function limits(box) {
	const authored = box.style.inlineSize;
	box.style.inlineSize = '0px';
	const min = contentWidth(box);
	box.style.inlineSize = '100000px';
	const max = contentWidth(box);
	box.style.inlineSize = authored;
	return { min, max };
}

function grip(figure) {
	const box = figure.querySelector(':scope > [data-preview]');
	if (!box || figure.querySelector(':scope > [role="separator"]')) return;
	const handle = document.createElement('div');
	handle.setAttribute('role', 'separator');
	handle.setAttribute('aria-orientation', 'vertical');
	handle.setAttribute('aria-label', `Resize ${box.dataset.preview || 'example'}`);
	handle.tabIndex = 0;
	box.after(handle);
	let bounds = limits(box);
	const rtl = () => getComputedStyle(box).direction === 'rtl';
	// The values in pixels, and the box's outer edge for the stylesheet to
	// put the grip on, kept current however the box's size changes.
	const update = () => {
		const now = contentWidth(box);
		handle.setAttribute('aria-valuemin', Math.round(bounds.min));
		handle.setAttribute('aria-valuemax', Math.round(bounds.max));
		handle.setAttribute('aria-valuenow', Math.round(now));
		handle.setAttribute('aria-valuetext', `${stopName(now, stops())}, ${Math.round(now)} pixels`);
		// The box's end edge from the figure's inline start, and its middle
		// from the figure's top; the figure is the grip's containing block.
		const edge = rtl() ? figure.clientWidth - box.offsetLeft : box.offsetLeft + box.offsetWidth;
		handle.style.setProperty('--_yeti-demo-edge', `${edge}px`);
		handle.style.setProperty('--_yeti-demo-middle', `${box.offsetTop + box.offsetHeight / 2}px`);
	};
	const set = (px) => {
		box.style.inlineSize = `${px}px`;
		update();
	};
	new ResizeObserver(update).observe(box);
	// The container changing width moves the max.
	new ResizeObserver(() => { bounds = limits(box); update(); }).observe(figure);

	handle.addEventListener('pointerdown', (event) => {
		if (event.button !== 0) return;
		event.preventDefault();
		handle.focus();
		bounds = limits(box);
		const start = contentWidth(box);
		const from = event.clientX;
		const backwards = rtl();
		// The grip captures the pointer, so a frame under it cannot take the
		// drag. The frame's pointer-events are left alone: turning them off for
		// the drag left Chromium sending the wheel to the page, not the frame,
		// for a while after.
		const move = (e) => set(widthFromDrag(start, e.clientX - from, backwards, bounds.min, bounds.max));
		handle.addEventListener('pointermove', move);
		handle.addEventListener('lostpointercapture', () => {
			handle.removeEventListener('pointermove', move);
		}, { once: true });
		handle.setPointerCapture(event.pointerId);
	});

	handle.addEventListener('keydown', (event) => {
		const { key } = event;
		if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
		event.preventDefault();
		bounds = limits(box);
		if (key === 'Home') return set(bounds.min);
		if (key === 'End') return set(bounds.max);
		const direction = (key === 'ArrowRight' ? 1 : -1) * (rtl() ? -1 : 1);
		set(stepWidth(contentWidth(box), direction, stops().map((stop) => stop.px), bounds.min, bounds.max));
	});
}

// The scheme switch. A frame takes its scheme from the browser, and browsers
// disagree: Chromium and Firefox hand a frame the scheme of the page around
// it, Safari hands it the system's. So the switch does not ask the browser.
// It writes the scheme into the framed page: data-scheme on its root, which
// is all a Yeti page needs, and, for a page that keeps its dark version in
// media rules, an email for one, each prefers-color-scheme test answered in
// place. The page's source is not touched, and a frame that follows a host
// page that has made no choice is not touched at all.
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const hostChoice = () => {
	const scheme = document.documentElement.dataset.scheme;
	return scheme === 'light' || scheme === 'dark' ? scheme : null;
};
const hostShowing = () => hostChoice() ?? (systemDark.matches ? 'dark' : 'light');
const asksScheme = (text) => /prefers-color-scheme/i.test(text);
// Per figure: its button and frame, the framed document last seen, and what
// that document said before anything in it was changed.
const switches = new WeakMap();

function forceScheme(state, doc, want) {
	// Nothing asked and nothing to give back: the framed page is not read.
	if (!want && !state.forced) return;
	state.forced = want;
	const root = doc.documentElement;
	// Each query is kept as written, so a second press starts from the
	// author's words and the frame can be given back exactly as it was.
	const answer = (holder, read, write) => {
		const was = state.was.get(holder) ?? read();
		if (!asksScheme(was)) return;
		state.was.set(holder, was);
		write(want ? forceMediaText(was, want) : was);
	};
	const walk = (holder) => {
		const list = holder.media;
		if (list) answer(list, () => list.mediaText, (text) => { list.mediaText = text; });
		let rules;
		try {
			rules = holder.cssRules;
		} catch {
			// A stylesheet from another origin cannot be read; it keeps
			// following the browser.
			return;
		}
		for (const rule of rules ?? []) {
			walk(rule);
			// An @import brings a stylesheet of its own.
			if (rule.styleSheet) walk(rule.styleSheet);
		}
	};
	for (const sheet of doc.styleSheets) walk(sheet);
	// A picture that swaps its file by scheme, a logo for the dark version.
	for (const source of doc.querySelectorAll('source[media]')) answer(source, () => source.media, (text) => { source.media = text; });

	if (want) {
		if (root.dataset.scheme !== want) {
			root.dataset.scheme = want;
			state.marked = true;
		}
	} else if (state.marked) {
		root.removeAttribute('data-scheme');
		state.marked = false;
	}
	// The canvas and the browser's own controls follow color-scheme. Only a
	// page that says it has both schemes is pinned to one: a Yeti page has
	// settled it from data-scheme already, and a page that never offered a
	// dark version keeps its light canvas, as it does on a dark system.
	if (state.pinned) root.style.removeProperty('color-scheme');
	state.pinned = false;
	if (want) {
		const offers = `${doc.defaultView.getComputedStyle(root).colorScheme} ${doc.querySelector('meta[name="color-scheme" i]')?.content ?? ''}`;
		if (/\blight\b/i.test(offers) && /\bdark\b/i.test(offers)) {
			root.style.colorScheme = want;
			state.pinned = true;
		}
	}
}

function applyScheme(figure) {
	const state = switches.get(figure);
	if (!state) return;
	const { button, frame, box } = state;
	const scheme = demoScheme(figure.dataset.scheme);
	// Null for a frame from another origin, a sandboxed one included: there
	// is nothing the page can do for it, so it gets no button to press.
	const doc = frame.contentDocument;
	// A document that is still arriving has no root element yet. It is left
	// alone, button and all, and the frame's load brings this back.
	const arrived = Boolean(doc?.documentElement);
	if (!scheme || !doc) button.remove();
	else if (arrived && !button.isConnected) box.prepend(button);
	if (!arrived) return;
	if (doc !== state.doc) {
		Object.assign(state, { doc, was: new Map(), forced: null, marked: false, pinned: false });
		// A framed Yeti page that loads the scheme module follows the host's
		// stored choice by itself, and takes its own data-scheme away when
		// that choice is taken back; the frame's scheme is put back on.
		state.watch?.disconnect();
		state.watch = new MutationObserver(() => applyScheme(figure));
		state.watch.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-scheme'] });
	}
	const host = hostShowing();
	const showing = !scheme || scheme === 'auto' ? host : scheme;
	forceScheme(state, doc, scheme && (scheme !== 'auto' || hostChoice()) ? showing : null);
	// Pressed while the frame is dark, as the page's own scheme button is.
	button.setAttribute('aria-pressed', String(showing === 'dark'));
}

function schemeSwitch(figure) {
	if (switches.has(figure) || !demoScheme(figure.dataset.scheme)) return applyScheme(figure);
	const box = figure.querySelector(':scope > [data-preview]');
	const frame = box?.querySelector(':scope > iframe');
	// Direct markup is the host page's own and follows the host's scheme.
	if (!frame) return;
	const button = document.createElement('button');
	button.type = 'button';
	button.title = `${box.dataset.preview || 'Example'} in dark mode`;
	button.setAttribute('aria-label', button.title);
	button.addEventListener('click', () => {
		const host = hostShowing();
		const scheme = demoScheme(figure.dataset.scheme) ?? 'auto';
		figure.dataset.scheme = flipDemoScheme(scheme === 'auto' ? host : scheme, host);
		applyScheme(figure);
	});
	switches.set(figure, { button, frame, box });
	// The framed page arrives later than the frame, and may be replaced.
	frame.addEventListener('load', () => applyScheme(figure));
	applyScheme(figure);
}

const applySchemes = () => document.querySelectorAll('.demo[data-scheme]').forEach(applyScheme);
// A frame that follows the host hears the host's own choice, and the
// system's when the host has made none.
new MutationObserver(applySchemes).observe(document.documentElement, { attributes: true, attributeFilter: ['data-scheme'] });
systemDark.addEventListener('change', applySchemes);

const enhance = (figure) => {
	fill(figure);
	grip(figure);
	schemeSwitch(figure);
};
const enhanceAll = (root) => root.querySelectorAll?.('.demo').forEach(enhance);
enhanceAll(document);
new MutationObserver((records) => {
	for (const record of records) for (const node of record.addedNodes) {
		if (node.nodeType !== Node.ELEMENT_NODE) continue;
		if (node.matches('.demo')) enhance(node);
		enhanceAll(node);
	}
}).observe(document.body, { childList: true, subtree: true });
// A figure given data-scheme later, or one whose value a script changes.
new MutationObserver((records) => {
	for (const { target } of records) if (target.matches('.demo')) schemeSwitch(target);
}).observe(document.body, { attributes: true, attributeFilter: ['data-scheme'], subtree: true });
