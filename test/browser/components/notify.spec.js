import { test, expect } from 'playwright/test';

// notify.js has its own spec, apart from notices.spec.js: that one checks the
// region's CSS in Chromium, and this one checks the module's behaviour.
// Runs in all three engines: popover, focus and timers differ across engines.
//
// The time a notice counts down is moved by hand. Installing the fake clock
// before load makes the module's setTimeout and performance.now fake ones,
// and pausing it once the page has loaded makes every jump exactly the time
// the test names. Reduced motion takes the fade down to almost nothing, and
// the fade itself runs on the page's own timeline, not the fake clock, so the
// end of a close is waited for with an assertion that retries.
const open = async (page, { file = 'notices', clock = true, height = 800 } = {}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 1280, height });
	if (clock) await page.clock.install();
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const response = await page.goto(`/test/browser/fixtures/components/${file}.html`);
	expect(response.status()).toBe(200);
	if (clock) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
	// Every yeti:notify and yeti:close heard on document, with the notice it
	// was about: its text, and whether it was then the last one in a region.
	await page.evaluate(() => {
		window.__events = [];
		for (const type of ['yeti:notify', 'yeti:close']) {
			document.addEventListener(type, (event) => {
				const el = event.target;
				window.__events.push({ type, text: el.textContent.trim().replace(/\s+/g, ' ').replace(/ ×$/, ''), last: el.matches('.notices > .alert:last-child') });
			});
		}
	});
	return errors;
};
const events = (page) => page.evaluate(() => window.__events);
// One task later every outcome of a click is known. Real timers only.
const turn = (page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
const notice = (page, text) => page.locator('#notices > .alert', { hasText: text });
// A hidden page, as a switched tab or a minimised window reports it.
const setHidden = (page, hidden) => page.evaluate((h) => {
	Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
	Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
	document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

test.describe('notify.js', () => {
	test('the region opens on load', async ({ page }) => {
		await open(page, { clock: false });
		// The fixture has no script of its own, only the two modules.
		expect(await page.evaluate(() => document.querySelectorAll('script:not([src])').length)).toBe(0);
		expect(await page.evaluate(() => [...document.querySelectorAll('.notices')].map((r) => r.matches(':popover-open')))).toEqual([true, true]);
	});

	test('server-rendered notices show once the module runs', async ({ page }) => {
		await open(page, { clock: false });
		await expect(page.locator('#first')).toBeVisible();
		await expect(page.locator('#second')).toBeVisible();
		await expect(page.locator('#top-first')).toBeVisible();
	});

	test('a region added after load opens and announces the notices it holds', async ({ page }) => {
		await open(page);
		await page.evaluate(() => {
			window.__events.length = 0;
			// As a body swapped in without a reload brings it: the region and the
			// notice the server rendered into it, inside what was added.
			document.querySelector('main').insertAdjacentHTML('beforeend', `<div><div class="notices" id="late" popover="manual" aria-live="polite" aria-label="Added later">
				<div class="alert" id="late-notice"><div>Signed in.</div> <button type="button" data-close aria-label="Dismiss">×</button></div>
			</div></div>`);
		});
		await expect.poll(() => page.evaluate(() => document.getElementById('late').matches(':popover-open'))).toBe(true);
		expect(await page.evaluate(() => window.__events.filter((e) => e.type === 'yeti:notify').map((e) => e.text))).toEqual(['Signed in.']);
	});

	test('a notify button clones its template', async ({ page }) => {
		await open(page);
		await page.click('#raise');
		await expect(page.locator('#notices > .alert')).toHaveCount(3);
		await expect(notice(page, 'Saved from a button.')).toHaveCount(1);
		await expect(page.locator('#top > .alert')).toHaveCount(2);
		await expect.poll(() => events(page)).toEqual([{ type: 'yeti:notify', text: 'Saved from a button.', last: true }]);
	});

	test('script can append a notice', async ({ page }) => {
		await open(page);
		await page.evaluate(() => {
			const alert = document.createElement('div');
			alert.className = 'alert';
			alert.innerHTML = '<div>Added by script.</div>';
			document.getElementById('notices').append(alert);
		});
		await expect.poll(() => events(page)).toEqual([{ type: 'yeti:notify', text: 'Added by script.', last: true }]);
	});

	test('rapid clicks raise one notice each', async ({ page }) => {
		await open(page);
		// Three clicks in one task, before the region's observer has run once.
		await page.evaluate(() => {
			const button = document.getElementById('raise');
			button.click();
			button.click();
			button.click();
		});
		await expect(notice(page, 'Saved from a button.')).toHaveCount(3);
		await expect.poll(async () => (await events(page)).filter((e) => e.type === 'yeti:notify').length).toBe(3);
	});

	test('a missing template or region does nothing', async ({ page }) => {
		const errors = await open(page, { clock: false });
		await page.click('#raise-missing');
		await turn(page);
		await expect(page.locator('#notices > .alert')).toHaveCount(2);
		expect(await events(page)).toEqual([]);
		expect(errors).toEqual([]);

		const none = await open(page, { file: 'notices-none', clock: false });
		await page.click('#raise');
		await turn(page);
		// querySelectorAll does not look inside a template, so this counts
		// only notices that reached the page.
		expect(await page.evaluate(() => document.querySelectorAll('.alert').length)).toBe(0);
		expect(await events(page)).toEqual([]);
		expect(none).toEqual([]);
	});

	test('a timed notice closes itself', async ({ page }) => {
		await open(page);
		await page.click('#raise-timed');
		const timed = notice(page, 'Saved for six seconds.');
		await expect(timed).toHaveCount(1);
		await page.clock.runFor(5900);
		await expect(timed).toHaveCount(1);
		await page.clock.runFor(200);
		await expect(timed).toHaveCount(0);
		expect(await events(page)).toEqual([
			{ type: 'yeti:notify', text: 'Saved for six seconds.', last: true },
			{ type: 'yeti:close', text: 'Saved for six seconds.', last: true },
		]);
	});

	test('a close by hand during a timed fade reports one close', async ({ page }) => {
		await open(page);
		await page.click('#raise-timed');
		const timed = notice(page, 'Saved for six seconds.');
		await expect(timed).toHaveCount(1);
		// A long fade, so the close button is clicked while notify.js's fade
		// still runs, and a listener on the notice, since a close dispatched
		// after it has left the page never reaches document.
		await timed.evaluate((el) => {
			el.style.setProperty('--yeti-duration-fast', '60000ms', 'important');
			el.__closes = 0;
			el.addEventListener('yeti:close', () => { el.__closes += 1; });
			window.__timed = el;
		});
		await page.clock.runFor(6100);
		await expect.poll(() => timed.evaluate((el) => el.getAnimations().length)).toBe(1);
		await timed.locator('[data-close]').click();
		await expect.poll(() => page.evaluate(() => window.__timed.getAnimations().length)).toBe(2);
		// Both fades end, the timer's first, as it began first. Waiting on
		// their finished promises here runs after both modules' own handlers
		// on them, so the count is final.
		const closes = await page.evaluate(async () => {
			const fades = window.__timed.getAnimations();
			for (const fade of fades) fade.finish();
			await Promise.all(fades.map((fade) => fade.finished));
			return window.__timed.__closes;
		});
		await expect(timed).toHaveCount(0);
		expect(closes).toBe(1);
	});

	test('hover pauses the timer', async ({ page }) => {
		await open(page);
		await page.click('#raise-timed');
		const timed = notice(page, 'Saved for six seconds.');
		await timed.hover();
		await page.clock.runFor(10000);
		await expect(timed).toHaveCount(1);
		// Away from the notice, to a corner of the page the region does not cover.
		await page.mouse.move(5, 5);
		await page.clock.runFor(6100);
		await expect(timed).toHaveCount(0);
	});

	test('focus pauses the timer', async ({ page }) => {
		await open(page);
		await page.click('#raise-timed');
		const timed = notice(page, 'Saved for six seconds.');
		await timed.locator('[data-close]').focus();
		await page.clock.runFor(10000);
		await expect(timed).toHaveCount(1);
		await timed.locator('[data-close]').blur();
		await page.clock.runFor(6100);
		await expect(timed).toHaveCount(0);
	});

	test('a hidden page pauses the timer', async ({ page }) => {
		await open(page);
		await page.click('#raise-timed');
		const timed = notice(page, 'Saved for six seconds.');
		await expect(timed).toHaveCount(1);
		await setHidden(page, true);
		await page.clock.runFor(10000);
		await expect(timed).toHaveCount(1);
		await setHidden(page, false);
		await page.clock.runFor(6100);
		await expect(timed).toHaveCount(0);
	});

	test('a notice holding a control ignores its timeout', async ({ page }) => {
		await open(page);
		await page.click('#raise-link');
		const held = notice(page, 'Moved to the bin.');
		await expect(held).toHaveCount(1);
		await page.clock.runFor(20000);
		await expect(held).toHaveCount(1);
	});

	test('the close button closes a notice', async ({ page }) => {
		await open(page, { clock: false });
		await page.click('#first [data-close]');
		await expect(page.locator('#first')).toHaveCount(0);
		await expect(page.locator('#second')).toHaveCount(1);
	});

	test('a new notice in a region that scrolls is brought into view', async ({ page }) => {
		// 400 high: ten notices are taller than the screen, so the region
		// scrolls, and it starts at the top, where the oldest are.
		await open(page, { clock: false, height: 400 });
		await page.evaluate(() => {
			const region = document.getElementById('notices');
			for (let i = 3; i <= 10; i += 1) {
				const alert = document.createElement('div');
				alert.className = 'alert';
				alert.id = `added-${i}`;
				alert.innerHTML = `<div>Notice ${i}.</div>`;
				region.append(alert);
			}
		});
		const placed = () => page.evaluate(() => {
			const region = document.getElementById('notices').getBoundingClientRect();
			const newest = document.getElementById('added-10').getBoundingClientRect();
			return { overflows: document.getElementById('notices').scrollHeight > document.getElementById('notices').clientHeight, inView: newest.top >= region.top - 1 && newest.bottom <= region.bottom + 1 };
		});
		await expect.poll(placed).toEqual({ overflows: true, inView: true });
	});
});
