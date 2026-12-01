import { test, expect } from 'playwright/test';
import { PAGE_HELPERS } from './lib/contrast.js';
import { contrast } from './lib/color.js';

// Forced colors (Windows high contrast): the system replaces author colors,
// so a state drawn only by a background or a border color can vanish. These
// tests turn the emulation on before the page loads.

// CSS rules are checked in Chromium, and forced-colors emulation differs by
// engine, so this file runs in Chromium only.
test.skip(({ browserName }) => browserName !== 'chromium', 'CSS rules are checked in Chromium, and forced-colors emulation differs by engine');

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

	test('a disabled switch is drawn in the disabled color', async ({ page }) => {
		await open(page, 'field');
		const gray = await systemColor(page, 'GrayText');
		const canvas = await systemColor(page, 'Canvas');
		for (const id of ['#sync-off', '#sync-on']) expect(await style(page, id, 'border-top-color'), id).toBe(gray);
		// Off: a gray thumb on the canvas. On: a gray track with the thumb cut
		// out of it in the canvas color, so on and off still differ by more
		// than where the thumb sits.
		expect(await style(page, '#sync-off', 'background-color')).toBe(canvas);
		expect(await style(page, '#sync-off', 'background-image')).toContain(gray);
		expect(await style(page, '#sync-on', 'background-color')).toBe(gray);
		expect(await style(page, '#sync-on', 'background-image')).toContain(canvas);
		expect(await style(page, '#sync-on', 'background-position-x')).not.toBe(await style(page, '#sync-off', 'background-position-x'));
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
		expect(top).toBe(await systemColor(page, 'Highlight'));
		expect(top).not.toBe(right);
	});
});

test.describe('forced colors: states and edges', () => {
	// A nav's split parent, its link and its toggle inside a .dropdown, as
	// the guide shows it. No fixture has one marked current, so the test
	// adds it to the bottom bar's list.
	const splitParent = (page) => page.locator('#bar-menu').evaluate((list) => {
		list.insertAdjacentHTML('beforeend', '<li><div class="dropdown"><a href="#" id="x-split" aria-current="page">Split</a><button type="button" popovertarget="x-split-menu" aria-label="Split pages"></button><ul id="x-split-menu" popover role="list"><li><a href="#">Page</a></li></ul></div></li>');
	});
	// The nav's tree below its threshold, its panel open. The groups inside
	// a panel show their pages in place.
	const navPanel = async (page) => {
		await page.setViewportSize({ width: 400, height: 700 });
		await page.locator('#nt-toggle').click();
		await expect(page.locator('#nt-leaf')).toBeVisible();
	};

	// Each row is a marked item and a sibling at rest in the same fixture,
	// and what to do to the page first, if anything.
	const marked = [
		['button', '#pressed', '#md'],
		['button', '#pressed-medium', '#md'],
		['badge', '#pressed', '#chip'],
		['badge', '#pressed-high', '#chip'],
		['badge', '#label', '#chip', (page) => page.locator('#label').click()],
		['buttons', '#pressed-group > [aria-pressed="true"]', '#pressed-group > [aria-pressed="false"]'],
		['buttons', '#s1', '#s2'],
		['pagination', '#p2', '#p3'],
		['tabs', '#t1', '#t2'],
		['tabs', '#f1', '#f2'],
		['tabs', '#v1', '#v2'],
		['tabs', '#vf1', '#vf2'],
		['tabnav', '#tn-issues', '#tn-code'],
		['tabnav', '#tn-high-current', '#tn-high-other'],
		['nav', '#current', '#plain'],
		['nav-bar', '#bar-home', '#bar-search'],
		['nav-bar', '#bar-account-link', '#bar-inbox', (page) => page.locator('#bar-account-link').evaluate((a) => a.setAttribute('aria-current', 'page'))],
		['nav-bar', '#x-split', '#bar-inbox', splitParent],
		// A current page inside one of the nav's dropdowns, in the bar and
		// in the open panel, and under the pointer there.
		['nav', '#nt-leaf', '#nt-lab-leaf'],
		['nav', '#nt-leaf', '#nt-history', navPanel],
		['nav', '#nt-leaf', '#nt-history', async (page) => {
			await navPanel(page);
			await page.locator('#nt-leaf').hover();
		}],
	];

	test('pressed, current and selected take the highlight', async ({ page }) => {
		const viewport = page.viewportSize();
		for (const [fixture, on, off, prepare] of marked) {
			await page.setViewportSize(viewport);
			await open(page, fixture);
			// tabs.js marks the first tab of each set selected once it runs.
			if (fixture === 'tabs') await expect(page.locator(on)).toHaveAttribute('aria-selected', 'true');
			if (prepare) await prepare(page);
			const highlight = await systemColor(page, 'Highlight');
			// Polled, because a tab or a link eases into its new fill.
			await expect.poll(() => style(page, on, 'background-color'), { message: `${fixture} ${on}` }).toBe(highlight);
			await expect.poll(() => style(page, on, 'color'), { message: `${fixture} ${on}` }).toBe(await systemColor(page, 'HighlightText'));
			// Left to the system, the text gets a backplate in the page's
			// background, which hides the highlight's text color. The computed
			// colors above are right either way, so this is what proves the
			// text is seen.
			expect(await style(page, on, 'forced-color-adjust'), `${fixture} ${on}`).toBe('none');
			expect(await style(page, off, 'background-color'), `${fixture} ${off}`).not.toBe(highlight);
		}
	});

	// A selected tab's edge, the underline or the side line, is the
	// highlight too, so the orientation rules that color it must not win.
	test('a selected tab\'s edge takes the highlight', async ({ page }) => {
		const edges = [
			['tabs', '#t1', ['border-block-end-color']],
			['tabs', '#f1', ['border-block-end-color']],
			['tabs', '#v1', ['border-inline-end-color']],
			['tabs', '#vf1', ['border-inline-end-color']],
			['tabnav', '#tn-issues', ['border-block-end-color']],
			['tabnav', '#tn-high-current', ['border-block-end-color']],
		];
		for (const [fixture, selector, props] of edges) {
			await open(page, fixture);
			if (fixture === 'tabs') await expect(page.locator(selector)).toHaveAttribute('aria-selected', 'true');
			const highlight = await systemColor(page, 'Highlight');
			for (const prop of props) {
				await expect.poll(() => style(page, selector, prop), { message: `${selector} ${prop}` }).toBe(highlight);
			}
		}
	});

	// The forced rules are repeated at the weight of the hover rules, so the
	// pointer must not bring back a fill or a color the system replaces.
	test('the pointer keeps pressed and disabled buttons in system colors', async ({ page }) => {
		await open(page, 'button');
		const highlight = await systemColor(page, 'Highlight');
		const gray = await systemColor(page, 'GrayText');
		for (const selector of ['#pressed', '#pressed-medium']) {
			await page.locator(selector).hover();
			await expect.poll(() => style(page, selector, 'background-color'), { message: selector }).toBe(highlight);
			await expect.poll(() => style(page, selector, 'color'), { message: selector }).toBe(await systemColor(page, 'HighlightText'));
		}
		for (const selector of ['#disabled', '#disabled-low']) {
			await page.locator(selector).hover({ force: true });
			await expect.poll(() => style(page, selector, 'color'), { message: selector }).toBe(gray);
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

	test('steps keep done and current in forced colors', async ({ page }) => {
		await open(page, 'steps');
		const highlight = await systemColor(page, 'Highlight');
		const highlightText = await systemColor(page, 'HighlightText');
		for (const id of ['#s1', '#s2']) {
			expect(await style(page, id, 'background-color', '::before'), id).toBe(highlight);
			expect(await style(page, id, 'color', '::before'), id).toBe(highlightText);
		}
		expect(await style(page, '#s3', 'background-color', '::before')).not.toBe(highlight);
		// The rail after a done step takes the highlight, the rest the text
		// color, so the rail still shows how far the process has come.
		expect(await style(page, '#s1', 'background-color', '::after')).toBe(highlight);
		expect(await style(page, '#s2', 'background-color', '::after')).toBe(await systemColor(page, 'CanvasText'));
	});

	test('initials keep an edge in forced colors', async ({ page }) => {
		await open(page, 'avatar');
		expect(await style(page, '#ini-md', 'border-top-style')).toBe('solid');
		expect(await style(page, '#ini-md', 'border-top-color')).toBe(await systemColor(page, 'CanvasText'));
	});
});

// More contrast: the three borders step up when the visitor asks for it.
// A token read as a custom property is its raw text, so each is resolved
// through a probe's color instead.
const resolved = (page, token) => page.evaluate((t) => {
	const probe = document.createElement('span');
	probe.style.color = `var(${t})`;
	document.body.append(probe);
	const value = getComputedStyle(probe).color;
	probe.remove();
	return value;
}, token);

const openMore = async (page, fixture, scheme, preference = 'more') => {
	await page.emulateMedia({ contrast: preference, colorScheme: scheme });
	await page.addInitScript(PAGE_HELPERS);
	const response = await page.goto(`/test/browser/fixtures/components/${fixture}.html`);
	expect(response.status()).toBe(200);
};

test.describe('more contrast', () => {
	for (const scheme of ['light', 'dark']) {
		test(`card and table borders reach 3:1 when more contrast is asked for (${scheme})`, async ({ page }) => {
			await openMore(page, 'card', scheme);
			const card = await page.evaluate(() => {
				const el = document.querySelector('#short');
				const edge = window.__yeti.rgb(getComputedStyle(el).borderTopColor);
				return { edge, page: window.__yeti.background(el.parentElement), raised: window.__yeti.background(el) };
			});
			expect(contrast(card.edge, card.page), 'card against the page').toBeGreaterThanOrEqual(3);
			expect(contrast(card.edge, card.raised), 'card against its raised surface').toBeGreaterThanOrEqual(3);

			await openMore(page, 'table', scheme);
			const rule = await page.evaluate(() => {
				const el = document.querySelector('#plain tbody td');
				return { edge: window.__yeti.rgb(getComputedStyle(el).borderBlockEndColor), bg: window.__yeti.background(el) };
			});
			expect(contrast(rule.edge, rule.bg), 'table rule').toBeGreaterThanOrEqual(3);
		});

		test(`a control border is the text color (${scheme})`, async ({ page }) => {
			await openMore(page, 'card', scheme);
			expect(await resolved(page, '--yeti-control-border')).toBe(await resolved(page, '--yeti-color-text'));
		});

		test(`a theme's own border wins (${scheme})`, async ({ page }) => {
			await openMore(page, 'card', scheme);
			await page.addStyleTag({ content: '@layer yeti.theme { :root { --yeti-color-border: rgb(255 0 0); } }' });
			expect(await style(page, '#short', 'border-top-color')).toBe('rgb(255, 0, 0)');
		});

		test(`nothing changes without the preference (${scheme})`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await page.goto('/test/browser/fixtures/components/card.html');
			const before = [await resolved(page, '--yeti-color-border'), await resolved(page, '--yeti-color-border-strong'), await resolved(page, '--yeti-control-border')];
			await page.emulateMedia({ contrast: 'no-preference' });
			const after = [await resolved(page, '--yeti-color-border'), await resolved(page, '--yeti-color-border-strong'), await resolved(page, '--yeti-control-border')];
			expect(after).toEqual(before);
			await page.emulateMedia({ contrast: 'more' });
			expect(await resolved(page, '--yeti-color-border')).not.toBe(before[0]);
		});
	}
});
