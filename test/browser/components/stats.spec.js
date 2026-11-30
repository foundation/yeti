import { test, expect } from 'playwright/test';
import { stage, rect, rects, style, px, token, axe } from '../lib/layout.js';
import { PAGE_HELPERS, expectAA } from '../lib/contrast.js';

const open = async (page, width = 1000) => {
	await page.addInitScript(PAGE_HELPERS);
	const response = await page.goto('/test/browser/fixtures/components/stats.html');
	expect(response.status()).toBe(200);
	await stage(page, width);
};

// How many distinct rows a set of boxes sits on.
const rowCount = (boxes) => new Set(boxes.map((r) => Math.round(r.top))).size;

test.describe('stats', () => {
	for (const dir of ['ltr', 'rtl']) {
		test(`the label sits above the value (${dir})`, async ({ page }) => {
			await open(page);
			await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
			const pairs = await page.evaluate(() => [...document.querySelectorAll('#plain > div')].map((div) => {
				const dt = div.querySelector('dt').getBoundingClientRect();
				const dd = div.querySelector('dd').getBoundingClientRect();
				return { dtBottom: dt.bottom, ddTop: dd.top, dtStart: document.dir === 'rtl' ? dt.right : dt.left, ddStart: document.dir === 'rtl' ? dd.right : dd.left };
			}));
			expect(pairs.length).toBe(4);
			for (const p of pairs) {
				expect(p.dtBottom).toBeLessThanOrEqual(p.ddTop + 0.5);
				expect(p.dtStart).toBeCloseTo(p.ddStart, 0);
			}
		});
	}

	test('the value is large, tight and tabular', async ({ page }) => {
		await open(page);
		expect(await px(page, '#plain dd', 'font-size')).toBeCloseTo(await token(page, '--yeti-text-2xl'), 1);
		expect(await px(page, '#sm dd', 'font-size')).toBeCloseTo(await token(page, '--yeti-text-xl'), 1);
		expect(await px(page, '#lg dd', 'font-size')).toBeCloseTo(await token(page, '--yeti-text-3xl'), 1);
		expect(await style(page, '#plain dd', 'font-variant-numeric')).toContain('tabular-nums');
		expect(parseFloat(await style(page, '#plain dd', 'font-weight'))).toBeGreaterThan(parseFloat(await style(page, '#plain dt', 'font-weight')));
		const lineHeight = await px(page, '#plain dd', 'line-height');
		expect(lineHeight / await px(page, '#plain dd', 'font-size')).toBeLessThan(1.3);
	});

	test('labels and notes are quiet', async ({ page }) => {
		await open(page);
		const muted = await page.evaluate(() => {
			const probe = document.createElement('i');
			probe.style.color = 'var(--yeti-color-text-muted)';
			document.body.append(probe);
			const value = getComputedStyle(probe).color;
			probe.remove();
			return value;
		});
		expect(await style(page, '#plain dt', 'color')).toBe(muted);
		expect(await style(page, '#plain dd.note', 'color')).toBe(muted);
		expect(await style(page, '#plain dd.note', 'font-size')).toBe(await style(page, '#plain dt', 'font-size'));
		expect(await style(page, '#plain dd:not(.note)', 'color')).not.toBe(muted);
	});

	test('stats wrap into columns at data-min', async ({ page }) => {
		// Four columns of the default xs minimum and their gaps need 1078px.
		await open(page, 1200);
		expect(rowCount(await rects(page, '#plain > div'))).toBe(1);
		expect(rowCount(await rects(page, '#wide > div'))).toBeGreaterThan(1);
		await stage(page, 400);
		expect(rowCount(await rects(page, '#plain > div'))).toBeGreaterThan(1);
	});

	test('data-min none puts one stat on each row', async ({ page }) => {
		await open(page, 1000);
		const boxes = await rects(page, '#none > div');
		expect(rowCount(boxes)).toBe(3);
	});

	test('stats keep the grid gap and no margin of their own', async ({ page }) => {
		await open(page);
		const [a, b] = await rects(page, '#plain > div');
		expect(b.left - a.right).toBeCloseTo(await token(page, '--yeti-space-md'), 0);
		expect(await style(page, '#plain > div:nth-child(2)', 'margin-top')).toBe('0px');
		expect(await style(page, '#plain dd', 'margin-left')).toBe('0px');
	});

	for (const scheme of ['light', 'dark']) {
		test(`text meets AA in ${scheme}`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await open(page);
			for (const sel of await page.evaluate(() => [...document.querySelectorAll('[data-contrast]')].map((el, i) => { el.dataset.contrastId = String(i); return `[data-contrast-id="${i}"]`; }))) {
				await expectAA(page, sel, { large: await page.evaluate((s) => document.querySelector(s).dataset.contrast === 'large', sel), label: `${sel} ${scheme}` });
			}
		});
	}

	test('has no accessibility violations', async ({ page }) => {
		await open(page);
		expect(await axe(page)).toEqual([]);
	});
});
