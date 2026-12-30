import { test, expect } from 'playwright/test';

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

const visit = async (page, { system = 'light' } = {}) => {
	await page.emulateMedia({ colorScheme: system });
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const response = await page.goto(FIXTURE);
	expect(response.status()).toBe(200);
	await page.evaluate(() => {
		window.__events = [];
		document.addEventListener('yeti:scheme', (event) => window.__events.push({ on: event.target.localName, ...event.detail }));
	});
	return errors;
};
const open = async (page, { system = 'light', stored } = {}) => {
	if (stored !== undefined) await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, stored]);
	return visit(page, { system });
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
const pinned = async (page, scheme) => {
	await expect(root(page)).toHaveAttribute('data-scheme', scheme);
	await expect(root(page)).toHaveCSS('color-scheme', scheme);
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

test('a click on a button\'s icon is a click on the button', async ({ page }) => {
	const errors = await open(page);
	await pressed(page, 'false');
	await page.locator('#icon').click();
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
	await page.locator('#late').click();
	await pinned(page, 'light');
	await pressed(page, 'false', [...BUTTONS, '#late']);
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
