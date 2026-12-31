// The scheme button: a button carrying data-action="scheme" flips the page
// between light and dark. The page starts by following the visitor's system
// setting. A click takes the other scheme, puts it on the root as
// data-scheme, which two rules in tokens/color.css turn into color-scheme,
// and remembers it in localStorage. A click that lands on what the system
// shows takes the attribute and the stored choice away again, so the page is
// back to following the system. Without this module such a button does
// nothing.
//
// aria-pressed says which scheme shows, true while it is dark, on every
// scheme button on the page, and the button's own CSS draws a pressed button.
// A button that holds its words twice, one child marked data-scheme="light"
// and one marked "dark", is the exception: the CSS shows the word that
// matches the page, so its name already says the state, and aria-pressed
// beside that name would say "Light mode, not pressed" on a light page.
//
// A module runs after the page is parsed, which is after a first paint, so a
// visitor who chose dark would see a light page for a moment on every load.
// One line in the head, before anything paints, prevents that:
//
//   <script>try{const s=localStorage.getItem('yeti-scheme');if(s)document.documentElement.dataset.scheme=s}catch{}</script>
//
// It is optional. A page without it works the same, with that moment.

// The two schemes a page can be pinned to. Anything else, a value an older
// script stored or one a person typed, is no choice at all.
function validScheme(value) {
	return value === 'light' || value === 'dark' ? value : null;
}

// What the page shows: the visitor's own choice when they have made one,
// else what their system asks for.
function showingScheme(override, system) {
	return override ?? system;
}

// A click takes the other scheme. When that is what the system shows anyway,
// there is nothing left to override and the page is in auto again.
function flipScheme(showing, system) {
	const scheme = showing === 'dark' ? 'light' : 'dark';
	return { scheme, auto: scheme === system };
}

// A page that loads yeti.js and this file as well has the module twice, at
// two addresses, and each copy would add its own listeners: one click would
// flip the page and flip it straight back, which looks like a button that
// does nothing. The mark is on the document, under a name both copies know,
// so the first one wires the page and the second finds it done.
const WIRED = Symbol.for('yeti.scheme');
if (!document[WIRED]) {
	document[WIRED] = true;

	const KEY = 'yeti-scheme';
	const buttons = 'button[data-action="scheme"]';
	const root = document.documentElement;
	const dark = matchMedia('(prefers-color-scheme: dark)');

	// A browser that blocks storage throws on every call, a read included. Such
	// a visitor still gets a button that works: the choice lasts for the page
	// and is not remembered.
	const read = () => {
		try {
			return localStorage.getItem(KEY);
		} catch {
			return null;
		}
	};
	const write = (scheme) => {
		try {
			if (scheme) localStorage.setItem(KEY, scheme);
			else localStorage.removeItem(KEY);
		} catch {}
	};

	const system = () => (dark.matches ? 'dark' : 'light');
	// The choice in force is the one on the root, not the one in storage, so a
	// page whose storage is blocked still knows what it shows.
	const override = () => validScheme(root.dataset.scheme);
	const showing = () => showingScheme(override(), system());

	const pin = (scheme) => {
		if (scheme) root.dataset.scheme = scheme;
		else root.removeAttribute('data-scheme');
	};

	const sync = () => {
		const pressed = String(showing() === 'dark');
		for (const button of document.querySelectorAll(buttons)) {
			if (button.querySelector(':scope > [data-scheme]')) button.removeAttribute('aria-pressed');
			else button.setAttribute('aria-pressed', pressed);
		}
	};

	// Dispatched on the root, the element whose scheme changed: a change that
	// comes from another tab or from the system has no button to speak for it.
	const report = () => {
		root.dispatchEvent(new CustomEvent('yeti:scheme', { bubbles: true, composed: true, detail: { scheme: showing(), auto: override() === null } }));
	};

	// A choice from an earlier visit, at once: the root is there before the body
	// is, and a page without the line in its head has waited long enough. A
	// stored value that is no scheme is removed, with whatever that line made of
	// it. With nothing stored the root is left alone, so a scheme the server
	// wrote there stands.
	const raw = read();
	const shown = showing();
	if (validScheme(raw)) {
		pin(raw);
	} else if (raw !== null) {
		write(null);
		if (!override()) pin(null);
	}
	// With the line in the head this changes nothing, and nothing is reported.
	// Without it the page has just changed scheme, and a script that drew
	// something for the old one needs to hear.
	if (showing() !== shown) report();

	// A module runs once the document is parsed, so this is usually at once.
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
	else sync();

	// A button added later says which scheme shows from the moment it arrives.
	new MutationObserver((records) => {
		const arrived = records.some((record) => [...record.addedNodes].some((node) => node.nodeType === 1 && (node.matches(buttons) || node.querySelector(buttons))));
		if (arrived) sync();
	}).observe(root, { childList: true, subtree: true });

	document.addEventListener('click', (event) => {
		const button = event.target?.closest?.(buttons);
		// A disabled button never gets the click. One marked aria-disabled does,
		// and the button's own docs promise that it ignores presses.
		if (!button || button.getAttribute('aria-disabled') === 'true') return;
		const { scheme, auto } = flipScheme(showing(), system());
		pin(auto ? null : scheme);
		write(auto ? null : scheme);
		sync();
		report();
	});

	// While the page follows the system, the CSS has already changed with it;
	// the buttons have not. A visitor's own choice outlasts the system's.
	dark.addEventListener('change', () => {
		if (override()) return;
		sync();
		report();
	});

	// What the store holds, put on the page: another page of this site made a
	// choice or took one back. Whether the page follows the system is part of
	// what is reported, so a choice taken back on the scheme that already
	// shows is heard too.
	const state = () => `${showing()} ${override() === null}`;
	const follow = () => {
		let raw;
		try {
			raw = localStorage.getItem(KEY);
		} catch {
			// A store that cannot be read says nothing, and the choice made on
			// this page stands.
			return;
		}
		const before = state();
		pin(validScheme(raw));
		sync();
		if (state() !== before) report();
	};

	// Another tab did it, or cleared the whole store, which is reported with
	// no key at all.
	addEventListener('storage', (event) => {
		if (event.key === KEY || event.key === null) follow();
	});

	// A page the back button brings back was frozen while that happened, and
	// heard nothing. persisted is false the first time a page is shown.
	addEventListener('pageshow', (event) => {
		if (event.persisted) follow();
	});
}
