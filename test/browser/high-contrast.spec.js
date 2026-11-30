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

const open = async (page, fixture, group = 'components') => {
	await page.emulateMedia({ forcedColors: 'active' });
	const response = await page.goto(`/test/browser/fixtures/${group}/${fixture}.html`);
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

	test('a range\'s track and thumb go back to the system\'s drawing too', async ({ page }) => {
		// Chromium does not compute styles for a range's parts, so this reads
		// the stylesheet: under forced colors the parts' own sizes and offsets
		// are reverted, or they lift the thumb off the system's track.
		await open(page, 'field');
		const reverted = await page.evaluate(() => {
			const rules = (list) => [...list].flatMap((r) => {
				const inner = r.styleSheet?.cssRules ?? r.cssRules;
				return inner ? [r, ...rules(inner)] : [r];
			});
			const all = [...document.styleSheets].flatMap((sheet) => rules(sheet.cssRules));
			return all.filter((r) => r.media?.mediaText === '(forced-colors: active)')
				.flatMap((m) => rules(m.cssRules))
				.filter((r) => r.selectorText?.includes('::-webkit-slider-thumb') && r.selectorText.includes('::-webkit-slider-runnable-track'))
				.map((r) => r.style.getPropertyValue('all'));
		});
		expect(reverted).toEqual(['revert']);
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
		// The system draws no bar for a progress element with its own
		// background, border or corner radius, so those must match a plain one.
		const looks = await page.evaluate(() => {
			const props = ['background-color', 'background-image', 'border-top-style', 'border-top-left-radius'];
			const read = (el) => props.map((p) => getComputedStyle(el).getPropertyValue(p));
			const plain = document.createElement('progress');
			document.body.append(plain);
			const result = { plain: read(plain), bar: read(document.querySelector('#bar')), busy: read(document.querySelector('#busy')) };
			plain.remove();
			return result;
		});
		expect(looks.bar).toEqual(looks.plain);
		expect(looks.busy).toEqual(looks.plain);
		expect(await style(page, '.progress[data-scroll]', 'background-color', '::before')).toBe(await systemColor(page, 'CanvasText'));
	});

	test('a spinner still shows its moving edge', async ({ page }) => {
		await open(page, 'spinner');
		const top = await style(page, '.spinner', 'border-top-color');
		const right = await style(page, '.spinner', 'border-right-color');
		expect(top).not.toBe(right);
	});

	test('a busy button still shows its moving edge', async ({ page }) => {
		await open(page, 'button');
		const top = await style(page, '#busy', 'border-top-color', '::after');
		const right = await style(page, '#busy', 'border-right-color', '::after');
		expect(top).not.toBe(right);
	});
});

test.describe('forced colors: states and edges', () => {
	// Each pair is a marked item and a sibling at rest in the same fixture.
	const marked = [
		['button', '#pressed', '#md'],
		['buttons', '#pressed-group > [aria-pressed="true"]', '#pressed-group > [aria-pressed="false"]'],
		['buttons', '#s1', '#s2'],
		['pagination', '#p2', '#p3'],
		['tabs', '#t1', '#t2'],
		['tabs', '#f1', '#f2'],
		['tabnav', '#tn-issues', '#tn-code'],
		['nav', '#current', '#plain'],
	];

	test('pressed, current and selected take the highlight', async ({ page }) => {
		for (const [fixture, on, off] of marked) {
			await open(page, fixture);
			// tabs.js marks the first tab selected once it runs.
			if (fixture === 'tabs') await expect(page.locator('#t1')).toHaveAttribute('aria-selected', 'true');
			const highlight = await systemColor(page, 'Highlight');
			expect(await style(page, on, 'background-color'), `${fixture} ${on}`).toBe(highlight);
			expect(await style(page, on, 'color'), `${fixture} ${on}`).toBe(await systemColor(page, 'HighlightText'));
			// Left to the system, the text gets a backplate in the page's
			// background, which hides the highlight's text color. The computed
			// colors above are right either way, so this is what proves the
			// text is seen.
			expect(await style(page, on, 'forced-color-adjust'), `${fixture} ${on}`).toBe('none');
			expect(await style(page, off, 'background-color'), `${fixture} ${off}`).not.toBe(highlight);
		}
	});

	test('a disabled button is drawn in the disabled color', async ({ page }) => {
		await open(page, 'button');
		const gray = await systemColor(page, 'GrayText');
		for (const selector of ['#disabled', '#disabled-low']) {
			expect(await style(page, selector, 'color'), selector).toBe(gray);
			expect(await style(page, selector, 'border-top-color'), selector).toBe(gray);
		}
		await open(page, 'buttons');
		expect(await style(page, '#s3', 'color')).toBe(gray);
	});

	// Each panel is opened, then its outline read with forced colors on and off.
	const panels = [
		['dropdown', '#menu-one', (page) => page.locator('#menu-one').evaluate((el) => el.showPopover())],
		['popover', '#share', (page) => page.locator('#share').evaluate((el) => el.showPopover())],
		['tooltip', '#top-tip', (page) => page.locator('#top-trigger').hover()],
		['dialog', '#confirm', (page) => page.locator('#confirm').evaluate((el) => el.showModal())],
		['nav', '#menu', async (page) => {
			await page.setViewportSize({ width: 400, height: 700 });
			await page.locator('#menu').evaluate((el) => el.showPopover());
		}],
	];

	test('floating panels keep an edge', async ({ page }) => {
		for (const [fixture, panel, show] of panels) {
			await open(page, fixture);
			await show(page);
			await expect(page.locator(panel)).toBeVisible();
			expect(await style(page, panel, 'outline-style'), panel).toBe('solid');
			expect(parseFloat(await style(page, panel, 'outline-width')), panel).toBeGreaterThan(0);
			expect(await style(page, panel, 'outline-color'), panel).toBe(await systemColor(page, 'CanvasText'));
			await page.emulateMedia({ forcedColors: 'none' });
			expect(await style(page, panel, 'outline-style'), panel).toBe('none');
		}
	});

	test('a carousel keeps its dots', async ({ page }) => {
		await open(page, 'carousel');
		expect(await style(page, '#dot1', 'background-color', '::before')).toBe(await systemColor(page, 'LinkText'));
	});

	test('a demo keeps its grip', async ({ page }) => {
		await open(page, 'demo');
		const grip = page.locator('#framed > [role="separator"]');
		await expect(grip).toBeAttached();
		expect(await grip.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await systemColor(page, 'CanvasText'));
	});

	test('the timeline keeps its rail and markers', async ({ page }) => {
		await open(page, 'timeline', 'layouts');
		const text = await systemColor(page, 'CanvasText');
		expect(await style(page, '#single', 'background-color', '::before')).toBe(text);
		expect(await style(page, '#s1', 'background-color', '::before')).toBe(text);
	});
});
