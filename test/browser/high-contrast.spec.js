import { test, expect } from 'playwright/test';

// Forced colors (Windows high contrast): the system replaces author colors,
// so a state drawn only by a background or a border color can vanish. These
// tests turn the emulation on before the page loads.

// The computed rgb() of a system color keyword, read from a throwaway probe.
export const systemColor = (page, keyword) => page.evaluate((k) => {
	const probe = document.createElement('span');
	probe.style.color = k;
	document.body.append(probe);
	const value = getComputedStyle(probe).color;
	probe.remove();
	return value;
}, keyword);

const open = async (page, fixture) => {
	await page.emulateMedia({ forcedColors: 'active' });
	const response = await page.goto(`/test/browser/fixtures/components/${fixture}.html`);
	expect(response.status()).toBe(200);
};
const style = (page, selector, prop, pseudo = null) => page.evaluate(([s, p, ps]) => getComputedStyle(document.querySelector(s), ps).getPropertyValue(p), [selector, prop, pseudo]);

test.describe('forced colors: form controls', () => {
	test('checkbox and radio fall back to the system\'s own drawing', async ({ page }) => {
		await open(page, 'field');
		for (const selector of ['.field input[type=checkbox]:not([role=switch])', 'input[type=radio]', 'input[type=range]']) {
			expect(await style(page, selector, 'appearance'), selector).toBe('auto');
		}
		await page.emulateMedia({ forcedColors: 'none' });
		for (const selector of ['.field input[type=checkbox]:not([role=switch])', 'input[type=radio]', 'input[type=range]']) {
			expect(await style(page, selector, 'appearance'), selector).toBe('none');
		}
	});

	test('a switch shows on and off', async ({ page }) => {
		await open(page, 'field');
		const on = '#dark-on';
		const off = '#dark';
		expect(await style(page, on, 'background-color')).toBe(await systemColor(page, 'Highlight'));
		expect(await style(page, off, 'background-color')).toBe(await systemColor(page, 'Canvas'));
		expect(await style(page, on, 'background-position-x')).not.toBe(await style(page, off, 'background-position-x'));
	});

	test('progress shows its bar', async ({ page }) => {
		await open(page, 'progress');
		expect(await style(page, 'progress.progress', 'appearance')).toBe('auto');
		expect(await style(page, '.progress[data-scroll]', 'background-color', '::before')).toBe(await systemColor(page, 'CanvasText'));
	});

	test('a spinner still shows its moving edge', async ({ page }) => {
		await open(page, 'spinner');
		const top = await style(page, '.spinner', 'border-top-color');
		const right = await style(page, '.spinner', 'border-right-color');
		expect(top).not.toBe(right);
	});
});
