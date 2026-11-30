A notice is also called a toast or a snackbar: a short message that arrives on its own and sits in a corner of the screen, above the page.

## When to use it

Feedback on something that just happened: "Saved", "Link copied", "Upload failed". The page stays usable while a notice shows. For a message that belongs in the flow of the page, next to the thing it is about, use an `alert` on its own.

## How it works

One region per page, written into the page by you, usually at the end of `body`. It carries `popover="manual"`, so it sits in the top layer above everything else, and neither Escape nor a click outside closes it. Each message in it is an ordinary `alert`.

```html demo sm
<div class="notices" popover="manual" aria-live="polite" aria-label="Notifications">
	<div class="alert" data-variant="success">
		<div><strong>Saved.</strong> Your changes are live.</div>
		<button type="button" data-close aria-label="Dismiss">×</button>
	</div>
</div>
```

The region is fixed at the bottom inline end of the screen, a medium space from the edges: the bottom right in a left-to-right page, the bottom left in a right-to-left one. `data-placement="top"` moves it to the top inline end. Those are its only two values; the inline end is the only side.

```html
<div class="notices" popover="manual" aria-live="polite" aria-label="Notifications" data-placement="top"></div>
```

Its width is the `xs` width, or the screen less a margin each side when that is narrower. Messages stack in a column in source order, newest last, with a small gap between them. At the bottom the newest sits nearest the edge; at the top the stack grows downward and the newest is at its foot. The region itself takes no clicks, so the page under its empty corner still works; only the messages do. A stack taller than the screen scrolls.

A message fades in over the fast duration when it arrives, which reduced motion collapses. Nothing slides. The close button is the alert's own `data-close`, which `alert.js` wires up, so a page with notices that can be closed loads `alert.js`.

The region is closed until script opens it. `notify.js` opens it on load, so without that module nothing in it shows.

## Accessibility

The region is the live region. Give it `aria-live="polite"`, so each message added to it is announced when the reader pauses, and a name, such as `aria-label="Notifications"`. It must be open before the first message arrives, or the live region is not there to hear it. Most notices need no role of their own. A message that must interrupt whatever the reader is doing, such as a failed payment or a lost connection, carries `role="alert"`. Say what happened in the words; the hue is decoration.

## Limits

- While a modal dialog is open, everything outside it is inert, so a notice cannot be focused or clicked. Feedback for something inside a dialog belongs in the dialog.
- A dropdown or popover opened after the region sits above it in the top layer, so it can cover a notice in the same corner.
- Without `notify.js` the region stays closed and nothing shows.
