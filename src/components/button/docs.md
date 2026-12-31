## When to use it

Anything the visitor does: submit, save, open, dismiss. Put the class on a `button` for an action and on an `a` for a link that should look like a button. One high-emphasis button per view is a good rule; the rest are medium or low, so the eye finds the main action.

## How it works

Three attributes and no classes. `data-variant` picks a hue from the palette and the button reads that hue's ladder for its fill, its hover step, and its outline text. `data-emphasis` picks how much of the ladder shows: `high` fills, `medium` outlines, `low` is text that tints on hover. `data-size` scales the text and the padding together so the shape holds. Hover, active, focus, disabled, pressed, and busy come from the element's own state, so nothing needs a script to look right.

A button is at least the control height, and a large one grows by the same step a large field does, so the two match in a row. Above that minimum, `--yeti-button-padding-block` and `--yeti-button-padding` set the padding as multiples of the size's space step.

Two values of `data-variant` are not hues: `black` and `white`. They do not follow the theme and do not flip with the scheme, which is what a button on a painted band needs, where the band's own hue would vanish into itself. They keep every state: black steps to a dark grey under the pointer, its outline and text forms wash with a translucent black, and white mirrors it.

```html demo sm
<section class="box" data-paint="warning">
	<h2>Start the season early</h2>
	<a class="button" href="#" data-variant="black">Book a place</a>
</section>
```

```html demo sm
<p>
	<a class="button" href="#" data-variant="secondary" data-emphasis="medium" data-size="lg">
		<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
		Read the docs
	</a>
</p>
```

A toggle needs no script when it is a native input. Put the class on a `label` wrapping a `radio` or `checkbox`: the input is hidden from sight but stays in Tab order, the label is filled while the input is checked, exactly as a pressed button is, draws the focus ring when the input has it, and dims when the input is disabled. The checked state submits with a form and, for radios sharing a name, the arrow keys move it. A real `<button aria-pressed>` looks the same, but moving `aria-pressed` from one button to the next is your script's job.

```html
<label class="button" data-emphasis="medium">
	<input type="checkbox" name="offline" checked>
	Keep maps offline
</label>
```

A link that is a button, `<a class="button">`, is drawn as a button and never underlined, since Yeti sets that inside its layer. A stylesheet of your own that underlines links on hover sits outside every layer and outranks it, so exclude buttons there: `a:hover:not(.button)`.

## Buttons that copy and share

`data-action` makes a button do one thing that the browser keeps for script. It takes `copy` or `share`. Both need the optional module `button.js`. A third value, `notify`, raises a notice; it belongs to `notify.js`, and the [notices](notices.md) page covers it. A fourth, `scheme`, switches the page between light and dark; it has its own module and [its own section](#switch-light-and-dark-mode) below. Without the module such a button does nothing at all, so on a page that does not load it, leave the button out, or add it with the script that loads the module.

```html
<pre id="install"><code>npm install @foundation/yeti</code></pre>
<button class="button" type="button" data-action="copy" data-target="install" data-done="Copied" aria-live="polite">Copy</button>

<button class="button" type="button" data-action="share" data-done="Link copied" aria-live="polite">Share</button>

<script type="module" src="…/js/button.js"></script>
```

### Copy

`data-action="copy"` copies text to the clipboard. `data-target` is the id of the element to copy, a bare id as `for` and `popovertarget` take. A click copies that element's text. Where the element is an `input`, a `textarea` or a `select`, its value is copied instead, including what was typed after the page loaded. Line breaks at the very end are dropped, so a pasted command does not run by itself. Nothing else is changed: indentation and inner line breaks are copied as they are.

The browser's clipboard works only in a secure context, which is a page on https or on localhost. Where it is missing, or the browser refuses the write, the button stays as it is and no label shows.

### Share

`data-action="share"` opens the browser's share sheet, the one a phone shows with its apps and contacts. With no `data-target` it shares the page: its title, and the address in its `<link rel="canonical">`, or its own address when it has none. To share another page, give `data-target` the id of a link; the button shares that link's address and its text.

Not every browser has a share sheet. Safari has one, and so do the browsers on phones; Firefox on a desktop has none, and Chrome has one on some systems only. Where there is none, the button copies the link to the clipboard, so it always does something useful.

A visitor who closes the sheet without sharing changes nothing.

### The label

`data-done` is optional. It is the label the button shows for two seconds once something is on the clipboard, in your own words. Then the button gets back exactly what it held before, the same nodes, so an icon survives. The button keeps its width while a shorter label shows, so nothing beside it moves.

On a copy button the label shows after every copy. On a share button it shows only where the link was copied because there was no share sheet. The sheet is its own sign, so word the label for the copy: "Link copied", not "Shared".

### Events

The module dispatches `yeti:copy` on the button each time it puts text on the clipboard, which includes a share button in a browser with no share sheet. It dispatches `yeti:share` once the share sheet reports that the visitor shared. Both bubble, so one listener on `document` hears every button on the page.

An action the module does not know is left alone, so a `data-action` that belongs to another script on the page does no harm.

## Switch light and dark mode

`data-action="scheme"` makes a button that lets the visitor choose between light and dark.

```html demo sm
<div class="cluster">
	<button class="button" type="button" data-action="scheme" data-emphasis="low" aria-pressed="false" aria-label="Dark mode" title="Switch between light and dark"></button>
	<button class="button" type="button" data-action="scheme" title="Switch between light and dark">
		<span data-scheme="light">Light mode</span>
		<span data-scheme="dark">Dark mode</span>
	</button>
</div>
```

It needs the optional module `scheme.js`, and without it the button does nothing.

```html
<button class="button" type="button" data-action="scheme" data-emphasis="low" aria-pressed="false" aria-label="Dark mode" title="Switch between light and dark"></button>

<script type="module" src="…/js/scheme.js"></script>
```

A page starts by following the visitor's system setting, as every Yeti page does. A click takes the other scheme: dark on a light page, light on a dark one. The module puts the choice on the root element as `data-scheme="dark"` or `data-scheme="light"`, and every color follows.

There is no third state to pick. When a click lands on the scheme the visitor's system shows anyway, the choice is taken away and the page follows the system again. A visitor who tries dark and clicks back has changed nothing.

The choice is kept in the browser's `localStorage` under `yeti-scheme`, so it holds on the next page and on the next visit, and other open tabs of the site change with it. Where the browser blocks storage the button still works, and the choice lasts for that page.

The choice is for the screen. A printed page is what it would be with no choice made, which a browser prints light.

Load the module once. `yeti.js` already holds it, so a page that loads `yeti.js` does not load `scheme.js` as well.

### The icon

Yeti draws the button's icon: a sun on a light page and a moon on a dark one. The markup carries no `svg`. A button with no words is the usual one:

```html
<button class="button" type="button" data-action="scheme" data-emphasis="low" aria-pressed="false" aria-label="Dark mode" title="Switch between light and dark"></button>
```

The stylesheet picks the icon, not the script, so it is right from the first paint. It follows the page: the visitor's choice when they have made one, and their system otherwise. A button in a bar that is forced dark on a light page still shows the sun, because it reports the page and not the bar.

The icon is the sign of the state, so the button is not filled while the page is dark as other pressed buttons are.

To use your own pair, set the two tokens. Each is an image used as a mask over the button's text color, so only the shape of the drawing counts and its own colors do not:

```css
:root {
	--yeti-scheme-icon-light: url("sun.svg");
	--yeti-scheme-icon-dark: url("moon.svg");
}
```

A button that carries its own `svg` keeps that one and gets none from Yeti. It is then an ordinary icon that does not change, so the button is filled while the page is dark.

### The words

Words on the button can follow the page as the icon does. Write them twice, one child marked `data-scheme="light"` and one marked `data-scheme="dark"`:

```html
<button class="button" type="button" data-action="scheme" title="Switch between light and dark">
	<span data-scheme="light">Light mode</span>
	<span data-scheme="dark">Dark mode</span>
</button>
```

The stylesheet shows the one that matches the page and hides the other, so the words are right from the first paint too. They are yours, in any language and at any length: "Light" and "Dark" work as well. The icon is drawn before them.

Words written straight into the button, with no such pair, stay as they are on both schemes.

### The name

A screen reader needs a name for the button, and something that says which scheme is on.

- **A button with no words** takes its name from `aria-label`. Name it for the dark scheme, "Dark mode", and leave the name alone. The module keeps the button's `aria-pressed`: `true` while the page shows dark, whether the visitor chose dark or their system did. A screen reader says "Dark mode, pressed" or "Dark mode, not pressed".
- **A button with the two words** is named by the word that shows, because the hidden one is hidden from a screen reader as well. That name already says the state, so this button carries no `aria-pressed`, and the module takes one off if it finds it.

A `title` says what a click does. A pointer held over the button shows it, which helps most on a button that is only an icon, and a screen reader reads it after the name. It does not stand in for the name: an icon-only button still needs its `aria-label`.

### Before the first paint

A module runs after the page is parsed, and the browser may paint before that. A visitor who chose dark on a light system would then see a light page for a moment on every load. One line in the `<head>` puts the stored choice on the root before anything is painted:

```html
<script>try{const s=localStorage.getItem('yeti-scheme');if(s)document.documentElement.dataset.scheme=s}catch{}</script>
```

Copy it as it is: an ordinary script, not a module and not deferred, because either of those would run too late. The line is optional. A page without it works the same, with that moment on each load. A site whose content security policy forbids inline scripts allows this one by its hash, or leaves it out. The [starter page](guides/install.md#start-a-page) has the line already.

### A browser that darkens pages itself

Safari's Adaptive Dark Mode and Chrome's Auto Dark Theme paint a light page dark for a visitor whose system is dark, when the page has no dark design of its own. A Yeti page has one and says so with `color-scheme: light dark`, so they leave it alone. A visitor's light choice is written as `color-scheme: light only`, which forbids that darkening, so the light page they asked for stays light.

### A site with one scheme

A site pinned to one scheme, with `html { color-scheme: light; }` in its theme or its own CSS, stays pinned. That rule outranks the visitor's choice, so the button would change nothing. Leave the button off such a site.

### The event

The module dispatches `yeti:scheme` each time the scheme the page shows changes: after a click, when another tab of the site changes the choice, when the back button brings back a page whose choice changed while it was away, when the visitor's system changes while the page follows it, and when the module applies a stored choice as it loads on a page without the line in its head. A choice taken back in another tab is reported even when the scheme stays the same, because `auto` has changed. It is dispatched on the root element, `<html>`, and not on the button, because a change that comes from another tab has no button. Its detail is `{ scheme, auto }`: `scheme` is `light` or `dark`, and `auto` is `true` while the page follows the system. It bubbles, so a listener on `document` hears it. Use it for what CSS cannot follow, such as a chart drawn on a canvas.

The event reports a change, so a script that draws on load reads the scheme for itself first. The visitor's choice is on the root when they have made one, and their system decides otherwise:

```js
const scheme = document.documentElement.dataset.scheme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
```

## Accessibility

A `button` is a button and an `a` is a link; the class changes the look, not the role, so use the element that matches what happens. An icon-only button needs an `aria-label`. A toggle is either a `label.button` wrapping a native radio or checkbox, whose own checked state is what a screen reader announces, or a button carrying `aria-pressed`, and the pressed look follows either. A button that is waiting on a request carries `aria-busy="true"` and `aria-disabled="true"` together: it dims, shows a progress cursor, and your handler ignores presses until the request returns. The focus ring is the page's ring and is never removed. A scheme button with no words is a toggle whose `aria-pressed` the module keeps, so give it an `aria-label` that does not change with the state; one whose words follow the page is named by the word that shows and carries no `aria-pressed`. A copy or share button needs `aria-live="polite"`, so a screen reader says the new label when it shows. Give it a `data-done` label too: without one, nothing tells any reader that something was copied. An icon-only copy or share button still needs an `aria-label`. Text over every fill meets AA in both color schemes; the test suite checks each variant.
