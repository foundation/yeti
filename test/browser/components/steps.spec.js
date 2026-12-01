import { test, expect } from 'playwright/test';
import { stage, rect, rects, style, px, axe } from '../lib/layout.js';
import { PAGE_HELPERS, expectAA } from '../lib/contrast.js';
import { contrast } from '../lib/color.js';

const open = async (page, width = 1000) => {
	await page.addInitScript(PAGE_HELPERS);
	const response = await page.goto('/test/browser/fixtures/components/steps.html');
	expect(response.status()).toBe(200);
	await stage(page, width);
};

const pseudo = (page, selector, which, prop) => page.evaluate(([s, w, p]) => getComputedStyle(document.querySelector(s), w).getPropertyValue(p), [selector, which, prop]);

// A token read as a custom property is its raw text, so it is resolved
// through a probe's color, which computes to the same form a background does.
const resolved = (page, token) => page.evaluate((t) => {
	const probe = document.createElement('span');
	probe.style.color = `var(${t})`;
	document.body.append(probe);
	const value = getComputedStyle(probe).color;
	probe.remove();
	return value;
}, token);

const fill = (page, selector) => pseudo(page, selector, '::before', 'background-color');

test.describe('steps', () => {
	test('done and current markers are filled, upcoming ones are outlined', async ({ page }) => {
		await open(page);
		const primary = await resolved(page, '--yeti-color-primary');
		expect(await fill(page, '#s1'), 'done').toBe(primary);
		expect(await fill(page, '#s2'), 'current').toBe(primary);
		expect(await fill(page, '#s3'), 'upcoming').not.toBe(primary);
		expect(await pseudo(page, '#s3', '::before', 'border-top-color')).toBe(await resolved(page, '--yeti-color-border-strong'));
		expect(await px(page, '#s3', 'font-size')).toBeGreaterThan(0);
	});

	test('current on the first item: nothing is done', async ({ page }) => {
		await open(page);
		const primary = await resolved(page, '--yeti-color-primary');
		expect(await fill(page, '#f1')).toBe(primary);
		expect(await fill(page, '#f2')).not.toBe(primary);
		expect(await fill(page, '#f3')).not.toBe(primary);
	});

	test('current on the last: every earlier step is done', async ({ page }) => {
		await open(page);
		const primary = await resolved(page, '--yeti-color-primary');
		for (const id of ['#l1', '#l2', '#l3']) expect(await fill(page, id), id).toBe(primary);
		expect(await pseudo(page, '#l1', '::before', 'content')).toContain('✓');
		expect(await pseudo(page, '#l3', '::before', 'content')).toContain('counter(');
	});

	test('no aria-current: every step is upcoming', async ({ page }) => {
		await open(page);
		const primary = await resolved(page, '--yeti-color-primary');
		const strong = await resolved(page, '--yeti-color-border-strong');
		for (const id of ['#n1', '#n2', '#n3']) {
			expect(await fill(page, id), id).not.toBe(primary);
			expect(await pseudo(page, id, '::before', 'border-top-color'), id).toBe(strong);
			expect(await pseudo(page, id, '::before', 'content'), id).toContain('counter(');
		}
	});

	test('a done step shows a check, not its number', async ({ page }) => {
		await open(page);
		// The computed content of a counter is the counter() function, not
		// the number it draws, so a number shows as counter( and a check as
		// its glyph.
		const done = await pseudo(page, '#s1', '::before', 'content');
		expect(done).toContain('✓');
		expect(done).not.toContain('counter(');
		expect(await pseudo(page, '#s2', '::before', 'content')).toContain('counter(');
		expect(await pseudo(page, '#s3', '::before', 'content')).toContain('counter(');
		// Numbered 1, 2, 3 through the list.
		expect(await page.evaluate(() => [...document.querySelectorAll('#second > li')].map((li) => getComputedStyle(li).counterIncrement))).toEqual(Array(3).fill('yeti-steps 1'));
	});

	test('the marks are not read aloud', async ({ page }) => {
		await open(page);
		const snapshot = await page.locator('#second').ariaSnapshot();
		expect(snapshot).not.toContain('✓');
		await expect(page.locator('#second')).toMatchAriaSnapshot(`
			- list "Checkout, current second":
			  - listitem:
			    - link "Cart"
			  - listitem: Delivery
			  - listitem: Payment
		`);
		await expect(page.locator('#none')).toMatchAriaSnapshot(`
			- list "Checkout, not started":
			  - listitem: Cart
			  - listitem: Delivery
			  - listitem: Payment
		`);
	});

	test('a row when wide, a column when narrow', async ({ page }) => {
		await open(page, 1000);
		const wide = await rects(page, '#second > li');
		for (const r of wide) expect(r.top).toBeCloseTo(wide[0].top, 0);
		expect(wide[1].left).toBeGreaterThan(wide[0].right - 1);
		await stage(page, 320);
		const narrow = await rects(page, '#second > li');
		for (let i = 1; i < narrow.length; i += 1) expect(narrow[i].top).toBeGreaterThan(narrow[i - 1].bottom - 1);
		// In a column the label sits beside its marker, not under it.
		const marker = parseFloat(await pseudo(page, '#s1', '::before', 'width'));
		expect(await px(page, '#s1', 'padding-inline-start')).toBeGreaterThan(marker);
		await stage(page, 700);
		const row = await rects(page, '#second > li');
		for (const r of row) expect(r.top).toBeCloseTo(row[0].top, 0);
		const lg = await rects(page, '#lg > li');
		for (let i = 1; i < lg.length; i += 1) expect(lg[i].top).toBeGreaterThan(lg[i - 1].bottom - 1);
	});

	test('data-orientation fixes the direction at any width', async ({ page }) => {
		const column = (list) => { for (let i = 1; i < list.length; i += 1) expect(list[i].top).toBeGreaterThan(list[i - 1].bottom - 1); };
		const row = (list) => { for (const r of list) expect(r.top).toBeCloseTo(list[0].top, 0); };
		await open(page, 1000);
		column(await rects(page, '#vertical > li'));
		row(await rects(page, '#horizontal > li'));
		// The rail runs down in the column and across in the row.
		expect(parseFloat(await pseudo(page, '#c1', '::after', 'height'))).toBeGreaterThan(parseFloat(await pseudo(page, '#c1', '::after', 'width')));
		expect(parseFloat(await pseudo(page, '#h1', '::after', 'width'))).toBeGreaterThan(parseFloat(await pseudo(page, '#h1', '::after', 'height')));
		await stage(page, 320);
		column(await rects(page, '#vertical > li'));
		row(await rects(page, '#horizontal > li'));
		expect(parseFloat(await pseudo(page, '#h1', '::after', 'width'))).toBeGreaterThan(parseFloat(await pseudo(page, '#h1', '::after', 'height')));
	});

	test('the rail follows the done steps', async ({ page }) => {
		for (const width of [1000, 320]) {
			await open(page, width);
			expect(await pseudo(page, '#s1', '::after', 'background-color'), `${width}px`).toBe(await resolved(page, '--yeti-color-primary'));
			expect(await pseudo(page, '#s2', '::after', 'background-color'), `${width}px`).toBe(await resolved(page, '--yeti-color-border'));
			expect(await pseudo(page, '#s3', '::after', 'content'), `${width}px: no rail after the last step`).toBe('none');
			// The rail is drawn: it has length along the direction of the list.
			const w = parseFloat(await pseudo(page, '#s1', '::after', 'width'));
			const h = parseFloat(await pseudo(page, '#s1', '::after', 'height'));
			expect(Math.max(w, h), `${width}px`).toBeGreaterThan(4);
		}
	});

	test('in a right-to-left page the row runs from the right', async ({ page }) => {
		await open(page, 1000);
		const [r1, r2, r3] = await rects(page, '#rtl > li');
		expect(r1.top).toBeCloseTo(r2.top, 0);
		expect(r1.left).toBeGreaterThan(r2.left);
		expect(r2.left).toBeGreaterThan(r3.left);
	});

	test('reads its variant and its size', async ({ page }) => {
		await open(page);
		expect(await fill(page, '#v2')).toBe(await resolved(page, '--yeti-color-success'));
		expect(parseFloat(await pseudo(page, '#v2', '::before', 'width'))).toBeGreaterThan(parseFloat(await pseudo(page, '#s2', '::before', 'width')));
	});

	for (const scheme of ['light', 'dark']) {
		test(`markers and labels meet AA in ${scheme}`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await open(page);
			for (const sel of await page.evaluate(() => [...document.querySelectorAll('[data-contrast]')].map((el, i) => { el.dataset.contrastId = String(i); return `[data-contrast-id="${i}"]`; }))) {
				await expectAA(page, sel, { label: `${sel} ${scheme}` });
			}
			// A marker's mark against its own fill, or against what is behind
			// it when it has none.
			for (const id of ['#s1', '#s2', '#s3', '#v2']) {
				const [fg, bg] = await page.evaluate((s) => {
					const el = document.querySelector(s);
					const cs = getComputedStyle(el, '::before');
					const own = window.__yeti.rgb(cs.backgroundColor);
					return [window.__yeti.rgb(cs.color), own[3] === 255 ? own : window.__yeti.background(el)];
				}, id);
				expect(contrast(fg, bg), `${id} marker ${scheme}`).toBeGreaterThanOrEqual(4.5);
			}
		});
	}

	test('has no accessibility violations', async ({ page }) => {
		await open(page);
		expect(await axe(page)).toEqual([]);
		await stage(page, 320);
		expect(await axe(page)).toEqual([]);
	});
});
