import { test, expect } from 'playwright/test';
import { stage, rect, rects, style, px, token, axe } from '../lib/layout.js';
import { PAGE_HELPERS, expectAA } from '../lib/contrast.js';

const open = async (page, width = 1000) => {
	await page.addInitScript(PAGE_HELPERS);
	const response = await page.goto('/test/browser/fixtures/components/badge.html');
	expect(response.status()).toBe(200);
	await stage(page, width);
};

test.describe('badge', () => {
	test('is one step smaller than its text, quiet by default, and steps up with emphasis', async ({ page }) => {
		await open(page);
		const text = await px(page, '#stage p', 'font-size');
		expect(await px(page, '#medium', 'font-size')).toBeCloseTo(text * 0.8, 0);
		expect(await px(page, '#lg', 'font-size')).toBeGreaterThan(await px(page, '#medium', 'font-size'));
		expect(await style(page, '#low', 'background-color')).toBe('rgba(0, 0, 0, 0)');
		expect(await style(page, '#high', 'background-color')).not.toBe(await style(page, '#medium', 'background-color'));
		const r = await rect(page, '#medium');
		expect(await px(page, '#medium', 'border-top-left-radius')).toBeGreaterThanOrEqual(r.height / 2);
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

	test('reads the small lettering width axis', async ({ page }) => {
		await open(page);
		expect(await style(page, '#medium', 'font-stretch')).toBe('100%');
		await page.addStyleTag({ content: ':root { --yeti-stretch-small: 75%; }' });
		expect(await style(page, '#medium', 'font-stretch')).toBe('75%');
	});

	test('a chip looks like a badge, not like the control it is', async ({ page }) => {
		await open(page);
		for (const id of ['#chip', '#label', '#link']) {
			expect(await style(page, id, 'background-color'), id).toBe(await style(page, '#plain', 'background-color'));
			expect(await style(page, id, 'font-size'), id).toBe(await style(page, '#plain', 'font-size'));
			expect(await style(page, id, 'text-decoration-line'), id).toBe('none');
		}
		expect(await style(page, '#chip', 'cursor')).toBe('pointer');
	});

	test('a chip takes one step more of the hue on hover', async ({ page }) => {
		await open(page);
		const rest = await style(page, '#chip', 'background-color');
		await page.hover('#chip');
		const hover = await style(page, '#chip', 'background-color');
		expect(hover).not.toBe(rest);
		expect(hover).not.toBe(await style(page, '#pressed', 'background-color'));
	});

	test('selected is filled: a pressed button, or a label whose box is checked', async ({ page }) => {
		await open(page);
		const filled = await style(page, '#high', 'background-color');
		expect(await style(page, '#pressed', 'background-color')).toBe(filled);
		expect(await style(page, '#label', 'background-color')).not.toBe(filled);
		await page.click('#label');
		expect(await page.isChecked('#box')).toBe(true);
		expect(await style(page, '#label', 'background-color')).toBe(filled);
		// A filled chip that is selected steps to strong, so it still shows.
		expect(await style(page, '#pressed-high', 'background-color')).not.toBe(filled);
	});

	test('a selected chip and a hovered chip meet AA', async ({ page }) => {
		await open(page);
		await expectAA(page, '#pressed', { label: 'pressed' });
		await expectAA(page, '#pressed-high', { label: 'pressed high' });
		await page.hover('#chip');
		await expectAA(page, '#chip', { label: 'hovered' });
	});

	test('a label chip shows a ring when its box has keyboard focus', async ({ page, browserName }) => {
		test.skip(browserName === 'webkit', 'headless WebKit does not Tab');
		await open(page);
		await page.focus('#pressed-high');
		await page.keyboard.press('Tab');
		expect(await page.evaluate(() => document.activeElement.id)).toBe('box');
		expect(await style(page, '#label', 'outline-style')).toBe('solid');
	});

	test('a disabled chip is dimmed and does not change on hover', async ({ page }) => {
		await open(page);
		expect(Number(await style(page, '#disabled', 'opacity'))).toBeLessThan(1);
		const rest = await style(page, '#disabled', 'background-color');
		await page.hover('#disabled', { force: true });
		expect(await style(page, '#disabled', 'background-color')).toBe(rest);
	});

	test('the remove button is a small round x that a pointer can hit within 24px', async ({ page }) => {
		await open(page);
		const b = await rect(page, '#remove');
		const text = await px(page, '#removable', 'font-size');
		expect(b.height).toBeLessThan(text * 1.5);
		expect(b.width).toBeCloseTo(b.height, 0);
		const cx = b.left + b.width / 2;
		const cy = b.top + b.height / 2;
		for (const [dx, dy] of [[-11, 0], [11, 0], [0, -11], [0, 11]]) {
			const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [cx + dx, cy + dy]);
			expect(hit, `${dx},${dy}`).toBe('remove');
		}
		// Yeti draws it and removes nothing: the page does that.
		await page.click('#remove');
		expect(await page.locator('#removable').count()).toBe(1);
	});

	test('has no accessibility violations', async ({ page }) => {
		await open(page);
		expect(await axe(page)).toEqual([]);
	});
});
