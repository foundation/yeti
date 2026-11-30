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

`notify.js` opens the region on load. A notice already in the region when the page loads, such as a "Saved" after a redirect, shows in the top layer once the module runs.

## Loading the modules

A page with notices loads two modules. `notify.js` opens the region, raises notices and closes timed ones. `alert.js` closes a notice when its close button is clicked. `yeti.js` holds both.

Both are optional. Without `notify.js` a region that holds notices when the page loads still shows them, in the same corner, but not in the top layer, so something on the page placed above it can cover it. An empty region shows nothing. Nothing raises a notice from a button, `data-timeout` is ignored, and no `yeti:notify` is dispatched. With `alert.js` loaded, the close button still works.

```html
<script type="module" src="…/js/alert.js"></script>
<script type="module" src="…/js/notify.js"></script>
```

## Raising a notice from a button

Give a button `data-action="notify"` and a `data-target` that names a `template`. A click puts a copy of what the template holds at the end of the region. Each click adds one, so three quick clicks raise three notices. A `data-target` that names no template does nothing, and so does a click on a page with no region.

```html demo sm
<button class="button" type="button" data-action="notify" data-target="saved">Save</button>
<template id="saved">
	<div class="alert" data-variant="success" data-timeout="6">
		<div><strong>Saved.</strong> Your changes are live.</div>
		<button type="button" data-close aria-label="Dismiss">×</button>
	</div>
</template>

<div class="notices" popover="manual" aria-live="polite" aria-label="Notifications"></div>
```

The `notify` action belongs to `notify.js`. `button.js` ignores actions it does not know, so a page can load both.

## Raising a notice from script

Append an `.alert` to the region. The module sees it arrive and treats it as one from a button: it reports it and starts its timer.

```js
const region = document.querySelector('.notices');
region.append(document.getElementById('saved').content.cloneNode(true));
```

A stack taller than the screen scrolls. When a notice arrives the region scrolls to its end, so the newest notice is in view.

## Closing on its own

`data-timeout` on the alert closes it after that many seconds. `data-timeout="6"` is six seconds; `data-timeout="0.5"` is half of one. When the time is up the notice fades over the fast duration and is removed, as a click on its close button does. Without `data-timeout`, or with a value that is not a positive number, a notice stays until it is closed.

The count pauses, and picks up where it left off:

- while the pointer is over the notice,
- while focus is inside it,
- while the page is hidden, such as in a background tab.

A notice that holds a control ignores `data-timeout`. A control is a link, a field, anything with a `tabindex`, or any button other than the close button. It must not vanish while someone reaches for it. Give such a notice a close button.

## Events

`notify.js` reports what happens. Both events bubble, so one listener on `document` hears every notice.

- `yeti:notify` is dispatched on a notice once it is in the region, however it got there.
- `yeti:close` is dispatched on a timed notice after its fade and before it is removed, while it is still in the page. `alert.js` dispatches the same event when the close button is clicked.

```js
document.addEventListener('yeti:notify', (event) => {
	console.log('A notice arrived:', event.target.textContent.trim());
});
```

## Accessibility

The region is the live region. Give it `aria-live="polite"`, so each message added to it is announced when the reader pauses, and a name, such as `aria-label="Notifications"`. It must be open before the first message arrives, or the live region is not there to hear it. Most notices need no role of their own. A message that must interrupt whatever the reader is doing, such as a failed payment or a lost connection, carries `role="alert"`. Say what happened in the words; the hue is decoration.

## Limits

- While a modal dialog is open, everything outside it is inert, so a notice cannot be focused or clicked. Feedback for something inside a dialog belongs in the dialog.
- A dropdown or popover opened after the region sits above it in the top layer, so it can cover a notice in the same corner.
- Without `notify.js` only the notices written into the page show, outside the top layer, and none closes on its own.
