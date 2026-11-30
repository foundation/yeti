import { test, expect } from 'playwright/test';
import { stage, rect, style, px, axe } from '../lib/layout.js';
import { PAGE_HELPERS, expectAA } from '../lib/contrast.js';

const open = async (page, width = 1000) => {
	await page.addInitScript(PAGE_HELPERS);
	const response = await page.goto('/test/browser/fixtures/components/avatar.html');
	expect(response.status()).toBe(200);
	await stage(page, width);
};

test.describe('avatar', () => {
	test('an avatar is as tall as a button of its size, and square', async ({ page }) => {
		await open(page);
		for (const size of ['sm', 'md', 'lg']) {
			const a = await rect(page, `#img-${size}`);
			const b = await rect(page, `#btn-${size}`);
			expect(Math.abs(a.height - b.height), size).toBeLessThanOrEqual(0.5);
			expect(Math.abs(a.width - a.height), size).toBeLessThanOrEqual(0.5);
		}
		const small = await rect(page, '#img-sm');
		const large = await rect(page, '#img-lg');
		expect(large.height).toBeGreaterThan(small.height);
	});

	test('round by default, square under a zero radius', async ({ page }) => {
		await open(page);
		const r = await rect(page, '#img-md');
		expect(await px(page, '#img-md', 'border-top-left-radius')).toBeGreaterThanOrEqual(r.height / 2);
		await page.addStyleTag({ content: ':root { --yeti-radius-full: 0; }' });
		expect(await style(page, '#img-md', 'border-top-left-radius')).toBe('0px');
	});

	test('the image fills the box', async ({ page }) => {
		await open(page);
		const a = await rect(page, '#img-md');
		const i = await rect(page, '#img-md > img');
		expect(Math.abs(i.width - a.width)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(i.height - a.height)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(i.x - a.x)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(i.y - a.y)).toBeLessThanOrEqual(0.5);
		expect(await style(page, '#img-md > img', 'object-fit')).toBe('cover');
	});

	test('initials are centered and tinted', async ({ page }) => {
		await open(page);
		const box = await rect(page, '#ini-md');
		const text = await page.evaluate(() => {
			const el = document.querySelector('#ini-md');
			const range = document.createRange();
			range.selectNodeContents(el);
			const r = range.getBoundingClientRect();
			return { cx: r.x + r.width / 2, cy: r.y + r.height / 2 };
		});
		expect(Math.abs(text.cx - (box.x + box.width / 2))).toBeLessThanOrEqual(1);
		expect(Math.abs(text.cy - (box.y + box.height / 2))).toBeLessThanOrEqual(1);
		const probe = async (name) => page.evaluate((n) => {
			const el = document.createElement('i');
			el.style.color = `var(${n})`;
			document.body.append(el);
			const v = getComputedStyle(el).color;
			el.remove();
			return v;
		}, name);
		expect(await style(page, '#ini-md', 'background-color')).toBe(await probe('--yeti-color-primary-subtle'));
		expect(await style(page, '#ini-md', 'color')).toBe(await probe('--yeti-color-primary-text'));
	});

	test('three letters fit at the small size', async ({ page }) => {
		await open(page);
		const box = await rect(page, '#three');
		const text = await page.evaluate(() => {
			const range = document.createRange();
			range.selectNodeContents(document.querySelector('#three'));
			const r = range.getBoundingClientRect();
			return { x: r.x, width: r.width };
		});
		// The box must be the styled square, or the comparison below proves nothing.
		expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(0.5);
		expect(box.width).toBeGreaterThan(text.width);
		expect(text.width).toBeGreaterThan(0);
		expect(text.width).toBeLessThanOrEqual(box.width);
		expect(text.x).toBeGreaterThanOrEqual(box.x);
	});

	test('an avatar inside a button sizes to the line, so the trigger is as tall as a plain button', async ({ page }) => {
		await open(page);
		const a = await rect(page, '#in-button');
		const b = await rect(page, '#trigger');
		const plain = await rect(page, '#plain');
		expect(Math.abs(a.width - a.height)).toBeLessThanOrEqual(0.5);
		expect(Math.abs(b.height - plain.height)).toBeLessThanOrEqual(0.5);
		// Inside the button's border box, and larger than the button's text.
		expect(a.y).toBeGreaterThanOrEqual(b.y);
		expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height);
		expect(a.height).toBeGreaterThan(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#trigger')).fontSize)));
	});

	for (const scheme of ['light', 'dark']) {
		test(`initials meet AA in ${scheme}`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await open(page);
			for (const sel of await page.evaluate(() => [...document.querySelectorAll('[data-contrast]')].map((el, i) => { el.dataset.contrastId = String(i); return `[data-contrast-id="${i}"]`; }))) {
				await expectAA(page, sel, { label: `${sel} ${scheme}` });
			}
		});
	}

	test('has no accessibility violations', async ({ page }) => {
		await open(page);
		expect(await axe(page)).toEqual([]);
	});
});
