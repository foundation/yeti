import { test, expect } from 'playwright/test';
import { rect, style, token, painted, axe } from '../lib/layout.js';
import { PAGE_HELPERS, expectAA } from '../lib/contrast.js';

// The viewport is sized before the page loads, since the region is placed
// against the viewport's own edges.
const load = async (page, { width = 1280, height = 800 } = {}) => {
	await page.addInitScript(PAGE_HELPERS);
	await page.setViewportSize({ width, height });
	const response = await page.goto('/test/browser/fixtures/components/notices.html');
	expect(response.status()).toBe(200);
	await painted(page);
};
// Opens a region the way notify.js will. Once the fixture loads that module
// the region is already open on load, and showPopover() on an open popover
// throws, so it is only called on a closed one.
const show = async (page, id) => {
	await page.evaluate((i) => {
		const el = document.getElementById(i);
		if (!el.matches(':popover-open')) el.showPopover();
	}, id);
	await painted(page);
};
// The layout viewport, without a scroll bar, which is what a fixed box is
// placed against.
const viewport = (page) => page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
// Within a pixel: the margin is a fluid token, so edges land on fractions.
const near = (actual, expected, label) => expect(Math.abs(actual - expected), `${label}: ${actual} against ${expected}`).toBeLessThanOrEqual(1);

test.describe('notices', () => {
	test('the region sits at the bottom inline end', async ({ page }) => {
		await load(page);
		await show(page, 'notices');
		const margin = await token(page, '--yeti-space-md');
		const vp = await viewport(page);
		const r = await rect(page, '#notices');
		near(vp.width - r.right, margin, 'right margin');
		near(vp.height - r.bottom, margin, 'bottom margin');
	});

	test('top placement', async ({ page }) => {
		await load(page);
		await show(page, 'top');
		const margin = await token(page, '--yeti-space-md');
		const vp = await viewport(page);
		const r = await rect(page, '#top');
		near(r.top, margin, 'top margin');
		near(vp.width - r.right, margin, 'right margin');
	});

	test('in a right-to-left page it sits at the left', async ({ page }) => {
		await load(page);
		await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
		await show(page, 'notices');
		const margin = await token(page, '--yeti-space-md');
		const vp = await viewport(page);
		const r = await rect(page, '#notices');
		near(r.left, margin, 'left margin');
		near(vp.height - r.bottom, margin, 'bottom margin');
	});

	test('it is never wider than xs or the screen less its margins', async ({ page }) => {
		await load(page, { width: 1280 });
		await show(page, 'notices');
		near((await rect(page, '#notices')).width, await token(page, '--yeti-width-xs'), 'at 1280');

		// xs is 16rem, so the screen's arm of the min() is the smaller only
		// on a viewport narrower than xs and its two margins: 280 is one.
		await load(page, { width: 280 });
		await show(page, 'notices');
		const margin = await token(page, '--yeti-space-md');
		near((await rect(page, '#notices')).width, 280 - 2 * margin, 'at 280');
	});

	test('messages stack in source order with a gap', async ({ page }) => {
		await load(page);
		await show(page, 'notices');
		const first = await rect(page, '#first');
		const second = await rect(page, '#second');
		expect(second.top).toBeGreaterThan(first.bottom);
		near(first.left, second.left, 'one column');
	});

	test('at the top the stack grows downward, newest last', async ({ page }) => {
		await load(page);
		await show(page, 'top');
		const first = await rect(page, '#top-first');
		const second = await rect(page, '#top-second');
		expect(second.top).toBeGreaterThan(first.bottom);
		near(first.left, second.left, 'one column');
	});

	test('a close button in the region takes the click', async ({ page }) => {
		await load(page);
		await show(page, 'notices');
		const button = await rect(page, '#first > [data-close]');
		const hit = await page.evaluate(([x, y]) => {
			const el = document.elementFromPoint(x, y);
			return { onButton: !!el?.closest('#first > [data-close]'), tag: el?.tagName };
		}, [button.left + button.width / 2, button.top + button.height / 2]);
		expect(hit.onButton, `hit ${hit.tag}`).toBe(true);
	});

	test('the region takes no clicks, its messages do', async ({ page }) => {
		await load(page);
		await show(page, 'notices');
		expect(await style(page, '#notices', 'pointer-events')).toBe('none');
		expect(await style(page, '#first', 'pointer-events')).toBe('auto');
		expect(await style(page, '#second', 'pointer-events')).toBe('auto');
		// A point in the gap between the two messages is inside the region's
		// box, and a hit there passes through it to the page.
		const first = await rect(page, '#first');
		const second = await rect(page, '#second');
		const hit = await page.evaluate(([x, y]) => {
			const el = document.elementFromPoint(x, y);
			return { inRegion: !!el?.closest('#notices'), tag: el?.tagName };
		}, [first.left + first.width / 2, (first.bottom + second.top) / 2]);
		expect(hit.inRegion, `hit ${hit.tag}`).toBe(false);
	});

	test('a closed, empty region shows nothing', async ({ page }) => {
		await load(page);
		// notify.js opens the region on load, so it is closed and emptied
		// here by hand: a closed region that holds notices still shows them.
		await page.evaluate(() => {
			const el = document.getElementById('notices');
			if (el.matches(':popover-open')) el.hidePopover();
			el.replaceChildren();
		});
		await painted(page);
		expect(await page.evaluate(() => document.getElementById('notices').matches(':popover-open'))).toBe(false);
		expect(await style(page, '#notices', 'display')).toBe('none');
		expect((await rect(page, '#notices')).height).toBe(0);
	});

	// Without notify.js the region is never opened. Notices written into it
	// still show, in the same corner, outside the top layer.
	const loadStatic = async (page) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		const response = await page.goto('/test/browser/fixtures/components/notices-static.html');
		expect(response.status()).toBe(200);
		await painted(page);
	};

	test('without notify.js a region that holds notices shows them at the bottom inline end', async ({ page }) => {
		await loadStatic(page);
		expect(await page.evaluate(() => document.getElementById('notices').matches(':popover-open'))).toBe(false);
		expect(await style(page, '#notices', 'display')).toBe('flex');
		expect(await style(page, '#notices', 'position')).toBe('fixed');
		const margin = await token(page, '--yeti-space-md');
		const vp = await viewport(page);
		const r = await rect(page, '#notices');
		near(vp.width - r.right, margin, 'right margin');
		near(vp.height - r.bottom, margin, 'bottom margin');
		near(r.width, await token(page, '--yeti-width-xs'), 'width');
		const first = await rect(page, '#first');
		expect(first.height).toBeGreaterThan(0);
		near(first.bottom, r.bottom, 'notice at the foot of the region');
	});

	test('without notify.js an empty region shows nothing', async ({ page }) => {
		await loadStatic(page);
		expect(await style(page, '#empty', 'display')).toBe('none');
		expect((await rect(page, '#empty')).height).toBe(0);
	});

	test('without notify.js the close button still closes a notice', async ({ page }) => {
		await loadStatic(page);
		await page.click('#first [data-close]');
		await expect(page.locator('#first')).toHaveCount(0);
		await painted(page);
		expect(await style(page, '#notices', 'display')).toBe('none');
	});

	test('a long stack scrolls', async ({ page }) => {
		await load(page, { width: 1000, height: 400 });
		await page.evaluate(() => {
			const region = document.getElementById('notices');
			for (let i = 3; i <= 10; i += 1) {
				const alert = document.createElement('div');
				alert.className = 'alert';
				alert.innerHTML = `<div>Notice ${i}.</div>`;
				region.append(alert);
			}
		});
		await show(page, 'notices');
		expect(await page.evaluate(() => document.querySelectorAll('#notices > .alert').length)).toBe(10);
		const margin = await token(page, '--yeti-space-md');
		const vp = await viewport(page);
		const r = await rect(page, '#notices');
		expect(r.height).toBeLessThanOrEqual(vp.height - 2 * margin + 1);
		expect(await style(page, '#notices', 'overflow-y')).toBe('auto');
		expect(await page.evaluate(() => {
			const el = document.getElementById('notices');
			return el.scrollHeight > el.clientHeight;
		})).toBe(true);
	});

	test('a message added to an open region fades in', async ({ page }) => {
		await load(page);
		await show(page, 'notices');
		const fades = await page.evaluate(() => {
			const alert = document.createElement('div');
			alert.className = 'alert';
			alert.innerHTML = '<div>Arrived.</div>';
			document.getElementById('notices').append(alert);
			return alert.getAnimations().some((a) => a.transitionProperty === 'opacity');
		});
		expect(fades).toBe(true);
	});

	for (const scheme of ['light', 'dark']) {
		test(`messages meet AA in ${scheme}`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: scheme });
			await load(page);
			await show(page, 'notices');
			await expectAA(page, '#first > div');
			await expectAA(page, '#second > div');
		});
	}

	test('axe', async ({ page }) => {
		await load(page);
		await show(page, 'notices');
		await show(page, 'top');
		expect(await axe(page)).toEqual([]);
	});
});
