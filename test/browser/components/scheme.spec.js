import { test, expect } from 'playwright/test';
import { withoutModule } from '../lib/layout.js';

// The scheme button: data-action="scheme" flips the page between light and
// dark, remembers the choice, and goes back to following the system when the
// choice is what the system shows anyway.
//
// The system's setting is the emulated one, and a stored choice is put there
// by a script that runs before the page's own, as a choice from an earlier
// visit would be. The fixture has no line in its head, so everything here is
// the module's doing; the starter's spec covers that line.
const FIXTURE = '/test/browser/fixtures/components/scheme.html';
const KEY = 'yeti-scheme';
const BUTTONS = ['#one', '#two', '#inert'];

// The same page with the line in its head that applies a stored choice
// before the first paint: the setup the docs recommend.
const WITH_HEAD_LINE = '/test/browser/fixtures/components/scheme-head.html';

const visit = async (page, { system = 'light', fixture = FIXTURE } = {}) => {
	await page.emulateMedia({ colorScheme: system });
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const response = await page.goto(fixture);
	expect(response.status()).toBe(200);
	await page.evaluate(() => {
		window.__events = [];
		document.addEventListener('yeti:scheme', (event) => window.__events.push({ on: event.target.localName, ...event.detail }));
	});
	return errors;
};
const open = async (page, { system = 'light', stored, fixture } = {}) => {
	if (stored !== undefined) await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, stored]);
	return visit(page, { system, fixture });
};
// A listener that is there before the module runs, for what the module
// reports while it loads.
const early = async (page) => {
	await page.addInitScript(() => {
		window.__early = [];
		document.addEventListener('yeti:scheme', (event) => window.__early.push({ on: event.target.localName, ...event.detail }));
	});
	return () => page.evaluate(() => window.__early);
};

const root = (page) => page.locator('html');
const stored = (page) => page.evaluate((key) => localStorage.getItem(key), KEY);
const events = (page) => page.evaluate(() => window.__events);
const pressed = async (page, value, buttons = BUTTONS) => {
	for (const id of buttons) await expect(page.locator(id), id).toHaveAttribute('aria-pressed', value);
};
// The page follows the system: nothing on the root, and the root's own
// color-scheme, which offers both.
const auto = async (page) => {
	await expect(root(page)).not.toHaveAttribute('data-scheme');
	await expect(root(page)).toHaveCSS('color-scheme', 'light dark');
};
// A light choice is "light only". The word only is for a browser that darkens
// light pages itself when the system is dark, as Safari's Adaptive Dark Mode
// and Chrome's Auto Dark Theme do: plain "light" is a page with no dark design
// to them, and they would paint the visitor's light page dark.
const SCHEME_CSS = { light: 'light only', dark: 'dark' };
const pinned = async (page, scheme) => {
	await expect(root(page)).toHaveAttribute('data-scheme', scheme);
	await expect(root(page)).toHaveCSS('color-scheme', SCHEME_CSS[scheme]);
};

test('in a light system the page follows it and no button is pressed', async ({ page }) => {
	const errors = await open(page);
	await auto(page);
	// #one was written pressed; the module is what says otherwise.
	await pressed(page, 'false');
	expect(errors).toEqual([]);
});

test('in a dark system the page follows it and every button is pressed', async ({ page }) => {
	const errors = await open(page, { system: 'dark' });
	await auto(page);
	await pressed(page, 'true');
	expect(errors).toEqual([]);
});

test('a click in a light system pins dark and remembers it', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(await stored(page)).toBe('dark');
	expect(await events(page)).toEqual([{ on: 'html', scheme: 'dark', auto: false }]);
	expect(errors).toEqual([]);
});

test('a second click lands on what the system shows, so the page follows it again', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await page.locator('#one').click();
	await auto(page);
	await pressed(page, 'false');
	expect(await stored(page)).toBe(null);
	expect(await events(page)).toEqual([
		{ on: 'html', scheme: 'dark', auto: false },
		{ on: 'html', scheme: 'light', auto: true },
	]);
	expect(errors).toEqual([]);
});

test('a click in a dark system pins light and remembers it', async ({ page }) => {
	const errors = await open(page, { system: 'dark' });
	await pressed(page, 'true');
	await page.locator('#one').click();
	await pinned(page, 'light');
	await pressed(page, 'false');
	expect(await stored(page)).toBe('light');
	expect(errors).toEqual([]);
});

test('a light choice in a dark system forbids the browser its own dark version', async ({ page }) => {
	const errors = await open(page, { system: 'dark', stored: 'light', fixture: WITH_HEAD_LINE });
	await expect(root(page)).toHaveCSS('color-scheme', 'light only');
	// Every color still takes its light side.
	const light = await page.evaluate(() => {
		const probe = document.body.appendChild(document.createElement('i'));
		probe.style.color = 'light-dark(rgb(1, 2, 3), rgb(4, 5, 6))';
		const color = getComputedStyle(probe).color;
		probe.remove();
		return color;
	});
	expect(light).toBe('rgb(1, 2, 3)');
	expect(errors).toEqual([]);
});

test('a click on a button\'s icon is a click on the button', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.locator('#dot').click();
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(errors).toEqual([]);
});

test('a button marked aria-disabled ignores the click', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	// force: Playwright itself will not click what it takes for disabled.
	await page.locator('#inert').click({ force: true });
	await auto(page);
	await pressed(page, 'false');
	expect(await stored(page)).toBe(null);
	expect(await events(page)).toEqual([]);
	expect(errors).toEqual([]);
});

test('a choice from an earlier visit is applied on load', async ({ page }) => {
	const errors = await open(page, { stored: 'dark' });
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(errors).toEqual([]);
});

test('a stored value that is no scheme is removed and the page follows the system', async ({ page }) => {
	const errors = await open(page, { stored: 'blue' });
	await pressed(page, 'false');
	await auto(page);
	expect(await stored(page)).toBe(null);
	expect(errors).toEqual([]);
});

test('the system turning dark while the page follows it presses the buttons', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.emulateMedia({ colorScheme: 'dark' });
	await pressed(page, 'true');
	await auto(page);
	expect(await events(page)).toEqual([{ on: 'html', scheme: 'dark', auto: true }]);
	expect(errors).toEqual([]);
});

test('the system turning dark leaves a visitor\'s light choice alone', async ({ page }) => {
	const errors = await open(page, { system: 'dark' });
	await pressed(page, 'true');
	await page.locator('#one').click();
	await pinned(page, 'light');
	await page.evaluate(() => { window.__events.length = 0; });
	// To light and back to dark: the system has changed twice, and the page
	// has not.
	await page.emulateMedia({ colorScheme: 'light' });
	await page.emulateMedia({ colorScheme: 'dark' });
	await pinned(page, 'light');
	await pressed(page, 'false');
	expect(await stored(page)).toBe('light');
	expect(await events(page)).toEqual([]);
	expect(errors).toEqual([]);
});

test('a button added after load says which scheme shows', async ({ page }) => {
	const errors = await open(page, { system: 'dark' });
	await pressed(page, 'true');
	await page.evaluate(() => {
		document.getElementById('buttons').insertAdjacentHTML('beforeend', '<span><button class="button" type="button" id="late" data-action="scheme">Dark mode</button></span>');
	});
	await pressed(page, 'true', ['#late']);
	// And one that arrives as the added node itself, not inside it.
	await page.evaluate(() => {
		const button = Object.assign(document.createElement('button'), { className: 'button', type: 'button', id: 'later', textContent: 'Dark mode' });
		button.dataset.action = 'scheme';
		document.getElementById('buttons').append(button);
	});
	await pressed(page, 'true', ['#later']);
	await page.locator('#late').click();
	await pinned(page, 'light');
	await pressed(page, 'false', [...BUTTONS, '#late', '#later']);
	expect(errors).toEqual([]);
});

test('where storage is blocked a click still flips this page', async ({ page }) => {
	await page.addInitScript(() => {
		const blocked = () => { throw new DOMException('The operation is insecure.', 'SecurityError'); };
		for (const method of ['getItem', 'setItem', 'removeItem']) Storage.prototype[method] = blocked;
	});
	const errors = await visit(page);
	await pressed(page, 'false');
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await pressed(page, 'true');
	await page.locator('#one').click();
	await auto(page);
	await pressed(page, 'false');
	expect(errors).toEqual([]);
});

test('another open tab follows the choice, and a cleared store', async ({ context, page }) => {
	const errors = await visit(page);
	const other = await context.newPage();
	const otherErrors = await visit(other);
	await pressed(other, 'false');
	await page.locator('#one').click();
	await pinned(other, 'dark');
	await pressed(other, 'true');
	expect(await events(other)).toEqual([{ on: 'html', scheme: 'dark', auto: false }]);
	// Clearing the whole store is reported with no key at all.
	await page.evaluate(() => localStorage.clear());
	await auto(other);
	await pressed(other, 'false');
	expect(errors).toEqual([]);
	expect(otherErrors).toEqual([]);
});

// A page kept in the back-forward cache is frozen: it hears no storage event
// while another page of the site changes the choice, and it is shown again as
// it was. The browser says so with a pageshow whose persisted is true, which
// is dispatched here by hand, with the store changed as that other page
// would have left it.
const comeBack = (page) => page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });

test('a page brought back by the back button picks up a choice made while it was away', async ({ page }) => {
	const errors = await visit(page);
	await pressed(page, 'false');
	await page.evaluate((key) => localStorage.setItem(key, 'dark'), KEY);
	await comeBack(page);
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(await events(page)).toEqual([{ on: 'html', scheme: 'dark', auto: false }]);
	// And one taken back while it was away.
	await page.evaluate((key) => localStorage.removeItem(key), KEY);
	await comeBack(page);
	await auto(page);
	await pressed(page, 'false');
	expect(errors).toEqual([]);
});

test('a page shown for the first time is left as the module made it', async ({ page }) => {
	const errors = await visit(page);
	await pressed(page, 'false');
	await page.evaluate((key) => {
		localStorage.setItem(key, 'dark');
		dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
	}, KEY);
	await auto(page);
	expect(await events(page)).toEqual([]);
	expect(errors).toEqual([]);
});

test('where storage is blocked a page brought back keeps the choice made on it', async ({ page }) => {
	await page.addInitScript(() => {
		const blocked = () => { throw new DOMException('The operation is insecure.', 'SecurityError'); };
		for (const method of ['getItem', 'setItem', 'removeItem']) Storage.prototype[method] = blocked;
	});
	const errors = await visit(page);
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await comeBack(page);
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(errors).toEqual([]);
});

test('going back to the system on the scheme that already shows is still reported', async ({ context, page }) => {
	const errors = await open(page, { system: 'dark', stored: 'dark' });
	await pinned(page, 'dark');
	const other = await context.newPage();
	await visit(other, { system: 'dark' });
	await other.evaluate((key) => localStorage.removeItem(key), KEY);
	await auto(page);
	await pressed(page, 'true');
	expect(await events(page)).toEqual([{ on: 'html', scheme: 'dark', auto: true }]);
	expect(errors).toEqual([]);
});

test('the page\'s colors follow the choice', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	const surface = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
	await auto(page);
	const light = await surface();
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await expect.poll(surface).not.toBe(light);
	expect(errors).toEqual([]);
});

test('a choice the module applies on load is reported', async ({ page }) => {
	const reported = await early(page);
	const errors = await open(page, { stored: 'dark' });
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(await reported()).toEqual([{ on: 'html', scheme: 'dark', auto: false }]);
	expect(errors).toEqual([]);
});

test('a stored choice that is what the page shows anyway is not reported on load', async ({ page }) => {
	const reported = await early(page);
	const errors = await open(page, { system: 'dark', stored: 'dark' });
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(await reported()).toEqual([]);
	expect(errors).toEqual([]);
});

// A page that loads yeti.js and scheme.js as well has the module twice, at
// two addresses. Two sets of listeners would flip the page and flip it back
// on one click, which looks like a button that does nothing.
test('a module loaded twice still flips once for one click', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.evaluate(() => import('/src/components/button/scheme.js?again'));
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await pressed(page, 'true');
	expect(await stored(page)).toBe('dark');
	expect(await events(page)).toEqual([{ on: 'html', scheme: 'dark', auto: false }]);
	expect(errors).toEqual([]);
});

test('a visitor\'s dark choice is for the screen, and print follows the browser', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.locator('#one').click();
	await pinned(page, 'dark');
	await page.emulateMedia({ media: 'print', colorScheme: 'light' });
	await expect(root(page)).toHaveAttribute('data-scheme', 'dark');
	await expect(root(page)).toHaveCSS('color-scheme', 'light dark');
	expect(errors).toEqual([]);
});

test.describe('with the line in the head', () => {
	test('a choice survives a reload, and so does taking it back', async ({ page }) => {
		const errors = await visit(page, { fixture: WITH_HEAD_LINE });
		await pressed(page, 'false');
		await page.locator('#one').click();
		await pinned(page, 'dark');
		await page.reload();
		await pinned(page, 'dark');
		await pressed(page, 'true');
		await page.locator('#one').click();
		await auto(page);
		await page.reload();
		await auto(page);
		await pressed(page, 'false');
		expect(await stored(page)).toBe(null);
		expect(errors).toEqual([]);
	});

	test('a stored value that is no scheme is taken off the root as well', async ({ page }) => {
		const errors = await open(page, { stored: 'blue', fixture: WITH_HEAD_LINE });
		await pressed(page, 'false');
		await auto(page);
		expect(await stored(page)).toBe(null);
		expect(errors).toEqual([]);
	});

	test('a choice the line has already applied is not reported again on load', async ({ page }) => {
		const reported = await early(page);
		const errors = await open(page, { stored: 'dark', fixture: WITH_HEAD_LINE });
		await pinned(page, 'dark');
		await pressed(page, 'true');
		expect(await reported()).toEqual([]);
		expect(errors).toEqual([]);
	});
});

// Yeti draws the icon: a sun on a light page and a moon on a dark one, as a
// mask over the button's text color. Each drawing is a token on the root,
// and which one shows is the stylesheet's doing, from the page's scheme, so
// it is right on the first paint with no script asked.
test.describe('the icon', () => {
	// A mark that only one of the two drawings carries.
	const SUN = 'circle';
	const MOON = '11.9309';
	const before = (page, id, property) => page.locator(id).evaluate((el, name) => getComputedStyle(el, '::before')[name], property);
	const draws = (page, id, mark) => expect.poll(() => before(page, id, 'maskImage'), `${id} draws ${mark}`).toContain(mark);
	const background = (page, id) => page.locator(id).evaluate((el) => getComputedStyle(el).backgroundColor);

	for (const [system, mark] of [['light', SUN], ['dark', MOON]]) {
		test(`follows a ${system} system with no module`, async ({ page }) => {
			await withoutModule(page, 'scheme');
			const errors = await visit(page, { system });
			await draws(page, '#two', mark);
			expect(errors).toEqual([]);
		});
	}

	for (const [system, choice, mark] of [['dark', 'light', SUN], ['light', 'dark', MOON]]) {
		test(`follows a stored ${choice} choice over a ${system} system, from the line in the head alone`, async ({ page }) => {
			await withoutModule(page, 'scheme');
			const errors = await open(page, { system, stored: choice, fixture: WITH_HEAD_LINE });
			await expect(root(page)).toHaveAttribute('data-scheme', choice);
			await draws(page, '#two', mark);
			expect(errors).toEqual([]);
		});
	}

	test('follows the system when the root carries a value that is no scheme', async ({ page }) => {
		await withoutModule(page, 'scheme');
		const errors = await open(page, { system: 'dark', stored: 'blue', fixture: WITH_HEAD_LINE });
		await expect(root(page)).toHaveAttribute('data-scheme', 'blue');
		await draws(page, '#two', MOON);
		expect(errors).toEqual([]);
	});

	test('changes with a click and changes back', async ({ page }) => {
		const errors = await open(page);
		await pressed(page, 'false');
		await draws(page, '#two', SUN);
		await page.locator('#two').click();
		await pinned(page, 'dark');
		await draws(page, '#two', MOON);
		await page.locator('#two').click();
		await auto(page);
		await draws(page, '#two', SUN);
		expect(errors).toEqual([]);
	});

	test('shows the page\'s scheme, not that of a band forced dark around it', async ({ page }) => {
		const errors = await open(page);
		await pressed(page, 'false');
		await expect(page.locator('#band')).toHaveCSS('color-scheme', 'dark');
		await draws(page, '#banded', SUN);
		expect(errors).toEqual([]);
	});

	test('is a square the size of the text, in the text\'s color', async ({ page }) => {
		const errors = await open(page);
		const text = await page.locator('#two').evaluate((el) => ({ size: getComputedStyle(el).fontSize, color: getComputedStyle(el).color }));
		expect(await before(page, '#two', 'width')).toBe(text.size);
		expect(await before(page, '#two', 'height')).toBe(text.size);
		expect(await before(page, '#two', 'backgroundColor')).toBe(text.color);
		expect(errors).toEqual([]);
	});

	test('sits beside the words of a button that has them', async ({ page }) => {
		const errors = await open(page);
		await draws(page, '#one', SUN);
		expect(errors).toEqual([]);
	});

	test('is the sign of the state, so the button is not filled as well', async ({ page }) => {
		const errors = await open(page, { system: 'dark' });
		await pressed(page, 'true', ['#one', '#two', '#single']);
		const plain = await background(page, '#plain');
		expect(await background(page, '#two')).toBe(plain);
		expect(await background(page, '#one')).toBe(plain);
		expect(errors).toEqual([]);
	});

	test('a button that brings its own svg gets no second icon, and keeps the fill', async ({ page }) => {
		const errors = await open(page, { system: 'dark' });
		await pressed(page, 'true', ['#single']);
		expect(await before(page, '#single', 'content')).toBe('none');
		expect(await background(page, '#single')).not.toBe(await background(page, '#plain'));
		expect(errors).toEqual([]);
	});

	test('a theme\'s own drawing takes the place of Yeti\'s', async ({ page }) => {
		const errors = await open(page);
		await page.evaluate(() => document.documentElement.style.setProperty('--yeti-scheme-icon-light',
			'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Crect id=\'theirs\' width=\'24\' height=\'24\'/%3E%3C/svg%3E")'));
		await draws(page, '#two', 'theirs');
		await draws(page, '#banded', 'theirs');
		expect(errors).toEqual([]);
	});

	test('a drawing set on one part of the page reaches only the buttons inside it', async ({ page }) => {
		const errors = await open(page);
		await page.evaluate(() => document.querySelector('#band').style.setProperty('--yeti-scheme-icon-light',
			'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Crect id=\'banded-own\' width=\'24\' height=\'24\'/%3E%3C/svg%3E")'));
		await draws(page, '#banded', 'banded-own');
		await draws(page, '#two', SUN);
		expect(errors).toEqual([]);
	});

	// Forced colors paint an element's background with the page's, which
	// would leave a masked icon the color of what is behind it.
	test('is drawn in the button\'s text color in forced colors', async ({ page, browserName }) => {
		test.skip(browserName !== 'chromium', 'forced-colors emulation differs by engine');
		await page.emulateMedia({ forcedColors: 'active' });
		const errors = await open(page);
		const system = (keyword) => page.evaluate((k) => {
			const probe = document.createElement('span');
			probe.style.cssText = `forced-color-adjust: none; color: ${k}`;
			document.body.append(probe);
			const color = getComputedStyle(probe).color;
			probe.remove();
			return color;
		}, keyword);
		expect(await before(page, '#two', 'backgroundColor')).toBe(await system('ButtonText'));
		expect(await before(page, '#inert', 'backgroundColor')).toBe(await system('GrayText'));
		expect(errors).toEqual([]);
	});
});

// A button may carry its words twice, once for each scheme, and the
// stylesheet shows the pair's one that matches the page, as it picks the icon.
test.describe('the words', () => {
	const shows = async (page, scheme) => {
		await expect(page.locator(`#${scheme}-word`), `the ${scheme} word`).toBeVisible();
		await expect(page.locator(`#${scheme === 'light' ? 'dark' : 'light'}-word`), 'the other word').toBeHidden();
	};

	for (const system of ['light', 'dark']) {
		test(`follow a ${system} system with no module`, async ({ page }) => {
			await withoutModule(page, 'scheme');
			const errors = await visit(page, { system });
			await shows(page, system);
			expect(errors).toEqual([]);
		});
	}

	for (const [system, choice] of [['dark', 'light'], ['light', 'dark']]) {
		test(`follow a stored ${choice} choice over a ${system} system, from the line in the head alone`, async ({ page }) => {
			await withoutModule(page, 'scheme');
			const errors = await open(page, { system, stored: choice, fixture: WITH_HEAD_LINE });
			await shows(page, choice);
			expect(errors).toEqual([]);
		});
	}

	test('change with a click and change back', async ({ page }) => {
		await visit(page);
		await shows(page, 'light');
		await page.locator('#words').click();
		await shows(page, 'dark');
		await page.locator('#words').click();
		await shows(page, 'light');
	});

	test('name the button for the scheme that shows', async ({ page }) => {
		await visit(page);
		await expect(page.locator('#words')).toHaveAccessibleName('Light mode');
		await page.locator('#words').click();
		await expect(page.locator('#words')).toHaveAccessibleName('Dark mode');
	});

	// The name already says which scheme shows. A pressed state beside it
	// would say "Light mode, not pressed" on a light page.
	test('say the state, so the module takes aria-pressed off such a button', async ({ page }) => {
		await visit(page, { system: 'dark' });
		await pressed(page, 'true');
		await expect(page.locator('#words')).not.toHaveAttribute('aria-pressed');
		await page.locator('#two').click();
		await pressed(page, 'false');
		await expect(page.locator('#words')).not.toHaveAttribute('aria-pressed');
	});

	test('sit beside the icon, which is still drawn', async ({ page }) => {
		await visit(page);
		const mask = await page.locator('#words').evaluate((el) => getComputedStyle(el, '::before').maskImage);
		expect(mask).toContain('circle');
		const [icon, word] = await page.locator('#words').evaluate((el) => [parseFloat(getComputedStyle(el, '::before').width), el.querySelector('#light-word').getBoundingClientRect().width]);
		expect(icon).toBeGreaterThan(0);
		expect(word).toBeGreaterThan(0);
	});
});
