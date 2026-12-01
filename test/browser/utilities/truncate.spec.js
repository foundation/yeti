import { test, expect } from 'playwright/test';
import { axe, painted } from '../lib/layout.js';

const open = async (page) => {
	const response = await page.goto('/test/browser/fixtures/utilities/truncate.html');
	expect(response.status()).toBe(200);
	await painted(page);
};

// The box against the text it holds: a cut block is no taller than its
// lines allow, and its content runs past it.
const measure = (page, id) => page.evaluate((i) => {
	const el = document.getElementById(i);
	const lh = parseFloat(getComputedStyle(el).lineHeight);
	return { lines: Math.round(el.clientHeight / lh), clipped: el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight + 1, ellipsis: getComputedStyle(el).textOverflow };
}, id);

test.describe('truncate', () => {
	test('one line by default, cut with an ellipsis', async ({ page }) => {
		await open(page);
		const one = await measure(page, 'one');
		expect(one.lines).toBe(1);
		expect(one.clipped).toBe(true);
		expect(one.ellipsis).toBe('ellipsis');
	});

	test('text that fits is left alone', async ({ page }) => {
		await open(page);
		const short = await measure(page, 'short');
		expect(short.lines).toBe(1);
		expect(short.clipped).toBe(false);
	});

	test('data-lines keeps that many lines and cuts the rest', async ({ page }) => {
		await open(page);
		expect((await measure(page, 'plain')).lines, 'the same text uncut runs longer').toBeGreaterThan(3);
		for (const [id, n] of [['two', 2], ['three', 3]]) {
			const m = await measure(page, id);
			expect(m.lines, id).toBe(n);
			expect(m.clipped, id).toBe(true);
		}
	});

	test('the whole text stays in the page for a screen reader', async ({ page }) => {
		await open(page);
		expect(await page.locator('#one a').textContent()).toContain('hiring plan for next year');
	});

	test('has no accessibility violations', async ({ page }) => {
		await open(page);
		expect(await axe(page)).toEqual([]);
	});
});
