import { test, expect } from 'playwright/test';
import { stage, rect, px, axe, painted } from '../lib/layout.js';

// Every test here runs in each engine on purpose: the reason the button
// exists is that a frame follows its host's scheme in Chromium and Firefox
// and not in WebKit.
const open = async (page, system = 'light') => {
	await page.emulateMedia({ colorScheme: system });
	const response = await page.goto('/test/browser/fixtures/components/demo-scheme.html');
	expect(response.status()).toBe(200);
	await stage(page, 1000);
	await painted(page);
	// The button shows once its frame has loaded and can be reached.
	await expect(page.locator('#email-box > button')).toBeVisible();
};
const LIGHT = 'rgb(255, 255, 255)';
const DARK = 'rgb(28, 24, 21)';
const button = (id) => `#${id}-box > button`;
// What the framed page paints, read inside the frame.
const inFrame = (page, id, selector, prop) => page.evaluate(([i, s, p]) => {
	const doc = document.getElementById(`${i}-frame`).contentDocument;
	return getComputedStyle(doc.querySelector(s))[p];
}, [id, selector, prop]);
const ground = (page, id) => inFrame(page, id, 'body', 'backgroundColor');
const state = (page, id) => page.evaluate((i) => ({
	figure: document.getElementById(i).dataset.scheme,
	pressed: document.querySelector(`#${i}-box > button`).getAttribute('aria-pressed'),
}), id);

test.describe('demo scheme button', () => {
	test('only a figure with data-scheme and a frame gets the button, one, in the bar', async ({ page }) => {
		await open(page);
		expect(await page.locator('#plain-box > button').count()).toBe(0);
		// Direct markup has no frame to switch; its own button is left as it is.
		expect(await page.locator('#direct-box > button').count()).toBe(1);
		expect(await page.locator('#direct-box > button#own').count()).toBe(1);
		expect(await page.locator(button('email')).count()).toBe(1);
		const [box, b, frame] = await Promise.all([rect(page, '#email-box'), rect(page, button('email')), rect(page, '#email-frame')]);
		// In the bar: above the frame, inside the box, toward its end.
		expect(b.bottom).toBeLessThanOrEqual(frame.top + 0.5);
		expect(b.top).toBeGreaterThanOrEqual(box.top);
		expect(b.left).toBeGreaterThan(box.left + box.width / 2);
		expect(b.width).toBeGreaterThan(12);
		// The width label keeps the end of the bar, where it is on every other
		// demo, and the button sits just before it, clear of it.
		const [label, plain] = await page.evaluate(() => ['email-box', 'plain-box'].map((id) => {
			const boxEl = document.getElementById(id);
			const s = getComputedStyle(boxEl, '::after');
			const right = boxEl.getBoundingClientRect().right - parseFloat(getComputedStyle(boxEl).borderRightWidth) - parseFloat(s.marginRight);
			// The label is a border-box, so its width holds its padding.
			const padding = s.boxSizing === 'border-box' ? 0 : parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
			return { fromEnd: boxEl.getBoundingClientRect().right - right, left: right - parseFloat(s.width) - padding };
		}));
		expect(label.fromEnd).toBeCloseTo(plain.fromEnd, 1);
		expect(b.right).toBeLessThanOrEqual(label.left + 0.5);
		expect(label.left - b.right).toBeLessThan(16);
		// The frame still fills the box under the bar.
		expect(frame.width).toBeCloseTo(box.width - 2 * await px(page, '#email-box', 'border-left-width'), 0);
		const name = await page.locator(button('email')).getAttribute('aria-label');
		expect(name).toContain('Email');
	});

	test('on a light system a press shows that one frame dark, and a second press lets it follow again', async ({ page }) => {
		await open(page, 'light');
		expect(await ground(page, 'email')).toBe(LIGHT);
		expect(await state(page, 'email')).toEqual({ figure: 'auto', pressed: 'false' });
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(DARK);
		// The compound rule and the nested one are the dark version too, and
		// the light-only rule is off.
		expect(await inFrame(page, 'email', '#p', 'color')).toBe('rgb(200, 200, 200)');
		expect(await inFrame(page, 'email', '#h', 'color')).toBe('rgb(250, 251, 252)');
		// So are a stylesheet whose own media attribute asks, and an import's.
		expect(await inFrame(page, 'email', '#p', 'textDecorationLine')).toBe('underline');
		expect(await inFrame(page, 'email', '#h', 'fontStyle')).toBe('italic');
		expect(await state(page, 'email')).toEqual({ figure: 'dark', pressed: 'true' });
		// Only that frame.
		expect(await ground(page, 'plain')).toBe(LIGHT);
		expect(await page.evaluate(() => document.documentElement.hasAttribute('data-scheme'))).toBe(false);
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(LIGHT);
		expect(await inFrame(page, 'email', '#h', 'color')).toBe('rgb(1, 2, 3)');
		expect(await inFrame(page, 'email', '#p', 'textDecorationLine')).toBe('none');
		expect(await inFrame(page, 'email', '#h', 'fontStyle')).toBe('normal');
		expect(await state(page, 'email')).toEqual({ figure: 'auto', pressed: 'false' });
	});

	test('on a dark system a press shows the frame light', async ({ page }) => {
		await open(page, 'dark');
		expect(await ground(page, 'email')).toBe(DARK);
		expect(await state(page, 'email')).toEqual({ figure: 'auto', pressed: 'true' });
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(LIGHT);
		expect(await inFrame(page, 'email', '#h', 'color')).toBe('rgb(1, 2, 3)');
		expect(await state(page, 'email')).toEqual({ figure: 'light', pressed: 'false' });
	});

	test('a frame that follows takes the host page\'s own choice, in every engine', async ({ page }) => {
		await open(page, 'light');
		await page.evaluate(() => { document.documentElement.dataset.scheme = 'dark'; });
		await expect.poll(() => ground(page, 'email')).toBe(DARK);
		expect(await state(page, 'email')).toEqual({ figure: 'auto', pressed: 'true' });
		// A frame without the attribute is left to the browser.
		expect(await page.locator('#plain-box > button').count()).toBe(0);
		// A press now lands on light, which is not what the host shows: an override.
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(LIGHT);
		expect(await state(page, 'email')).toEqual({ figure: 'light', pressed: 'false' });
		// The host goes back to the system: the override stays, and a press
		// that lands on what the host shows ends it.
		await page.evaluate(() => { document.documentElement.removeAttribute('data-scheme'); });
		await expect.poll(() => state(page, 'email')).toEqual({ figure: 'light', pressed: 'false' });
		expect(await ground(page, 'email')).toBe(LIGHT);
		await page.click(button('email'));
		await expect.poll(() => state(page, 'email')).toEqual({ figure: 'dark', pressed: 'true' });
		await page.click(button('email'));
		await expect.poll(() => state(page, 'email')).toEqual({ figure: 'auto', pressed: 'false' });
		expect(await ground(page, 'email')).toBe(LIGHT);
	});

	test('a figure written with data-scheme="dark" starts its frame dark', async ({ page }) => {
		await open(page, 'light');
		await expect.poll(() => ground(page, 'pinned')).toBe(DARK);
		expect(await state(page, 'pinned')).toEqual({ figure: 'dark', pressed: 'true' });
	});

	test('a frame that loads again keeps the scheme it was given', async ({ page }) => {
		await open(page, 'light');
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(DARK);
		await page.evaluate(() => new Promise((resolve) => {
			const frame = document.getElementById('email-frame');
			frame.addEventListener('load', resolve, { once: true });
			frame.srcdoc = frame.srcdoc.replace('Hello', 'Hello again');
		}));
		expect(await page.evaluate(() => document.getElementById('email-frame').contentDocument.getElementById('h').textContent)).toBe('Hello again');
		await expect.poll(() => ground(page, 'email')).toBe(DARK);
		expect(await state(page, 'email')).toEqual({ figure: 'dark', pressed: 'true' });
	});

	test('a picture that swaps its file by scheme swaps with the frame', async ({ page }) => {
		await open(page, 'light');
		const logo = () => page.evaluate(() => document.getElementById('email-frame').contentDocument.getElementById('logo').currentSrc);
		expect(await logo()).toContain('%23222');
		await page.click(button('email'));
		await expect.poll(logo).toContain('%23ddd');
		await page.click(button('email'));
		await expect.poll(logo).toContain('%23222');
	});

	test('a stylesheet from another origin, which script cannot read, does not stop the switch', async ({ page }) => {
		await page.route('https://sheets.example/dark.css', (route) => route.fulfill({ contentType: 'text/css', body: 'p { margin: 0; }' }));
		await open(page, 'light');
		const closed = await page.evaluate(() => new Promise((resolve) => {
			const doc = document.getElementById('email-frame').contentDocument;
			const link = doc.createElement('link');
			link.rel = 'stylesheet';
			link.href = 'https://sheets.example/dark.css';
			link.addEventListener('load', () => {
				try {
					void link.sheet.cssRules;
					resolve(false);
				} catch {
					resolve(true);
				}
			});
			// First in the head, so it is the first stylesheet the switch meets.
			doc.head.prepend(link);
		}));
		// The fixture is only a test of this if the sheet really is closed.
		expect(closed).toBe(true);
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(DARK);
		expect(await state(page, 'email')).toEqual({ figure: 'dark', pressed: 'true' });
	});

	test('a frame whose page has not arrived stops nothing, and gets its button when the page does', async ({ page }) => {
		await open(page, 'light');
		// Listened for from here on: at load WebKit logs, as an error, that the
		// fixture's sandboxed frame was asked for its document and refused.
		const errors = [];
		page.on('pageerror', (error) => errors.push(error.message));
		await page.evaluate(() => {
			const wrap = document.createElement('div');
			wrap.innerHTML = `<figure class="demo" id="late" data-scheme="auto" data-height="sm"><div data-preview="Late" id="late-box"><iframe id="late-frame" title="Late, live"></iframe></div></figure>
				<figure class="demo" id="after" data-height="sm"><div data-preview="After" tabindex="0" id="after-box"><p>After.</p></div></figure>`;
			document.getElementById('stage').append(wrap);
			// A document that is still arriving has no root element yet.
			document.getElementById('late-frame').contentDocument.documentElement?.remove();
		});
		// The demo after it is still set up.
		await expect(page.locator('#after-box ~ [role="separator"]')).toHaveCount(1);
		expect(errors).toEqual([]);
		await page.evaluate(() => new Promise((resolve) => {
			const frame = document.getElementById('late-frame');
			frame.addEventListener('load', resolve, { once: true });
			frame.srcdoc = document.getElementById('email-frame').srcdoc;
		}));
		await expect(page.locator(button('late'))).toBeVisible();
		await page.click(button('late'));
		await expect.poll(() => ground(page, 'late')).toBe(DARK);
		expect(errors).toEqual([]);
	});

	test('a frame the page cannot reach gets no button to press', async ({ page }) => {
		await open(page);
		await expect(page.locator(button('sealed'))).toBeHidden();
	});

	test('a framed Yeti page is switched by its own data-scheme', async ({ page }) => {
		await open(page, 'light');
		await expect(page.locator(button('yeti'))).toBeVisible();
		const root = () => page.evaluate(() => {
			const el = document.getElementById('yeti-frame').contentDocument.documentElement;
			return { attr: el.getAttribute('data-scheme'), scheme: getComputedStyle(el).colorScheme };
		});
		expect((await root()).attr).toBe(null);
		await page.click(button('yeti'));
		await expect.poll(async () => (await root()).attr).toBe('dark');
		expect((await root()).scheme).toContain('dark');
		expect((await root()).scheme).not.toContain('light');
		await page.click(button('yeti'));
		await expect.poll(async () => (await root()).attr).toBe(null);
	});

	test('while it follows, the button says what the system changes to', async ({ page }) => {
		await open(page, 'light');
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect.poll(() => state(page, 'email')).toEqual({ figure: 'auto', pressed: 'true' });
	});

	test('has no accessibility violations, following and overridden', async ({ page }) => {
		await open(page);
		expect(await axe(page)).toEqual([]);
		await page.click(button('email'));
		await expect.poll(() => ground(page, 'email')).toBe(DARK);
		expect(await axe(page)).toEqual([]);
	});
});
