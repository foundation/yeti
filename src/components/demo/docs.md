## When to use it

Showing a piece of Yeti markup and letting the reader see how it behaves as its box gets narrower. Documentation, a pattern library, a design-system page. Not for content a reader has to have: the box is a demonstration, and the markup should be on the page as code as well.

## How it works

The demo is the one part not in `yeti.css` and `yeti.js`, since most sites never show one. A page that does loads its two files after them:

```html
<link rel="stylesheet" href="…/yeti.css">
<link rel="stylesheet" href="…/css/components/demo/demo.css">
<script type="module" src="…/yeti.js"></script>
<script type="module" src="…/js/demo.js"></script>
```

The frames it builds load `yeti.css` and `yeti.js` alone, since an example never needs the demo.

The preview box is a size container the reader can drag narrower and wider: from its bottom corner with the browser's own handle, or, with `demo.js` loaded, by a grip on its end edge. Whatever Yeti markup is inside responds exactly as it would anywhere else, because a Yeti component measures its own box; a card puts its picture beside the text once the box reaches `md`. A bar across the top of the box names the example, from the value of `data-preview`, and at its end a label names the stop the box is at, `xs` through `2xl`, flipping at the same widths the components change. That is the framework's responsive model, applied to itself.

The box can hold the example two ways. On a page that already loads Yeti, put the markup straight in; on any other page, the docs site among them, put an `iframe` in with the example in its `srcdoc` and a link to `yeti.css` and `yeti.js` ahead of it, so nothing from the host page leaks into the example and every module is there. Either way, the box starts at `data-height`'s height, `md` when absent: a frame cannot size to its content, and neither does the box, so a tall example scrolls inside whichever form it's in. `data-resize="both"` lets the reader pull the box taller too, never shorter than the `sm` height; width alone is the default, because width is what the demo is for. `data-width` sets the width the box starts at, using the width vocabulary, so a demo can open at `sm` and lead with the narrow form. That width names the example's own width: the box's edge and, on direct markup, its inset sit outside it, which is why the label in the bar agrees with the attribute, as long as the container is at least that wide. In a narrower container the box is capped at the container, and the label names the capped width instead. The code goes in a `details` under the box, collapsed behind a summary that reads as plain text and underlines when the pointer reaches it.

```html
<figure class="demo" data-width="lg">
	<div data-preview="Card" tabindex="0">
		<article class="card">
			<h2>Direct</h2>
			<p>Plain markup on a Yeti page.</p>
		</article>
	</div>
	<details>
		<summary>View Code</summary>
		<pre><code>&lt;article class="card"&gt;…&lt;/article&gt;</code></pre>
	</details>
</figure>
```

## With the module

A framed demo written by hand carries the example twice, escaped into `srcdoc` and again as code, and the two drift. Load `demo.js` and write the code once: an iframe with neither `srcdoc` nor `src`, or an empty box, is filled from the `pre` under it, with the host page's own Yeti stylesheet linked ahead of the example, or the stylesheet named in `data-stylesheet`, and the Yeti modules, so the frame is a whole Yeti page and an example that needs a module has it. The host's stylesheet is found by its file name, `yeti.css` or `yeti.min.css`, and a cache key after the name, `yeti.css?v=3`, is kept in the frame's link. The modules are the bundle the host page loads itself, `yeti.js` or `yeti.min.js`, at the same address, key included, so the frame runs the file the page runs. A page that does not load the bundle, and a figure with `data-stylesheet`, get `yeti.js` from the folder beside the stylesheet, `yeti.min.js` beside `yeti.min.css`. Relative picture paths resolve beside that stylesheet too. A frame the author pointed at a page with `src` keeps that page, whatever code sits under it. Without the module the code still shows and the box stays empty, so a page that never loads it loses nothing it wrote. The docs site does not use it: its pages are generated with the frame filled, so they work anywhere, GitHub included.

The module also puts a grip on each box's end edge, a small pill halfway down it, because the browser's own corner is easy to miss, Safari does not draw one on the box at all, and it does nothing for touch or the keyboard. Drag the grip with a mouse or a finger, and the edge follows; focus it with Tab, and the arrow keys step the box to the next or previous width stop, `sm`, `md`, `lg` and so on, with Home and End taking it to its narrowest and widest. Under the pointer, in focus or mid-drag, the grip and the box's whole end edge take the focus color. The browser's corner then handles only height, and only with `data-resize="both"`. Without the module nothing changes: the corner resizes the width, with a mouse or a trackpad.

```html
<figure class="demo">
	<div data-preview="Card"></div>
	<details>
		<summary>View Code</summary>
		<pre><code>&lt;article class="card"&gt;…&lt;/article&gt;</code></pre>
	</details>
</figure>
```

### Light and dark

A frame takes its scheme from the browser, and browsers do not agree: Chrome and Firefox hand a frame the scheme of the page around it, Safari hands it the visitor's system setting. So a framed page with a dark version, an email, say, could not be shown both ways, and on a site with a [scheme button](button.md#switch-light-and-dark-mode) it followed that button in some browsers only. Put `data-scheme="auto"` on the figure and the module adds a button to the bar, just before the width label: a sun while the frame is light, a moon while it is dark. A press shows that one frame in the other scheme and leaves the page and every other demo alone. A press that lands on what the host page shows takes the override away, and the frame follows the host again. Nothing is stored; a reload starts from the attribute.

```html
<figure class="demo" data-scheme="auto" data-height="xl">
	<div data-preview="Newsletter"><iframe title="Newsletter, live" src="newsletter.html"></iframe></div>
</figure>
```

| `data-scheme` | The frame |
| --- | --- |
| absent | No button. The frame is left to the browser, as before. |
| `auto` | Follows the host page: its scheme button when the visitor has pressed it, else the system. The same in every browser. |
| `light`, `dark` | Starts in that scheme, whatever the host shows. |

The module writes the attribute as the reader presses, so `data-scheme` on the figure always says what the frame shows, and a script that sets it changes the frame. The button is off unless the attribute is there.

The scheme is written into the framed page, not asked of the browser. A Yeti page needs only `data-scheme` on its root, which the module sets. A page that keeps its dark version in `@media (prefers-color-scheme: dark)` rules, which is how an email does it, has each of those tests answered in place, in a rule, an `@import`, a `<link media>` or a `<source media>` inside a `picture`, and the rest of the query is left as written. The page's source is not changed, and a frame that follows a host with no choice made is not touched at all.

Three limits. The page must be one the host can reach: its own origin, or `srcdoc`. A frame from another origin, a sandboxed one included, gets no button. A stylesheet the framed page loads from another origin cannot be read and keeps following the browser. And a script inside the frame that asks `matchMedia` still hears the browser's answer.

## Accessibility

Give the frame a `title`. Give a box holding direct markup `tabindex="0"`: markup taller than the box scrolls, and a scrollable region must be reachable from the keyboard. A framed box does not need one, because the iframe fills it exactly and it never scrolls. With the module, the grip is a separator in the tab order, named "Resize" and the example's name, that the arrow keys, Home and End move, and it announces the width stop and the width in pixels. Without it the handle is the browser's, which means a mouse or a trackpad; a keyboard or touch reader sees the demo at its starting size. The scheme button is a real button in the tab order, ahead of the frame, named with the example's name and "in dark mode"; `aria-pressed` is true while the frame is dark, so it is announced as a toggle. Either way the code is there, and a demo must never be the only place the markup lives. The bar and the stop label are generated content and are not announced: the name in `data-preview` is a visual heading for the box, and the iframe's `title` carries the same name to assistive tech. The bar stays put while direct markup scrolls beneath it.
