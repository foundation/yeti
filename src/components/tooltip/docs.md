## When to use it

A few words about a control whose purpose is not obvious from its face, most often an icon-only button. Never for anything the reader has to have: there is no hover on a touch screen, and a tooltip that matters is a tooltip that will be missed.

## How it works

The component wraps a trigger and a bubble. The bubble is hidden until the trigger is hovered or reached by keyboard, which is why it needs no script: `:hover` and `:has(:focus-visible)` on the wrapper do the whole job. A click leaves the trigger focused too, but that focus is not the kind `:focus-visible` shows, so a mouse click opens nothing; only Tabbing to the trigger does. It is deliberately not a `popover`, because nothing but script can open one of those, and a script is exactly what this component should not need.

Where anchor positioning exists the bubble is fixed and anchored to the trigger, so a scrolling ancestor cannot clip it, and `data-placement` moves it to any of the four sides. Where it is missing the bubble falls back to absolute positioning above the trigger, which is fine until it sits inside something that scrolls.

A caret bridges the gap between the bubble and the trigger, on whichever side the bubble sits. It is anchored to the trigger rather than to the bubble, because a bubble near the edge of the viewport slides sideways to stay on screen and a caret carried along with it would end up pointing at nothing. It takes the bubble's color and needs no markup of its own.

A bubble with no room on its side, such as one above a trigger at the top of the viewport, flips to the opposite side, and its caret flips with it. That needs anchored container queries, which only Chromium has so far. Elsewhere the bubble stays on its side even with no room there, because moving the bubble without its caret would leave the caret pointing at nothing.

```html
<span class="tooltip" data-placement="end">
	<button class="button" type="button" aria-label="Copy" aria-describedby="copy-tip" data-emphasis="low">⧉</button>
	<span role="tooltip" id="copy-tip">Copies the link</span>
</span>
```

## Accessibility

The trigger references the bubble with `aria-describedby`, so a screen reader announces the hint with the control rather than leaving it stranded in the page. The bubble appears on focus as well as hover, so a keyboard reader gets it too.

Keep it to a few words, and put nothing interactive inside: there is no way to move focus into a bubble that disappears when focus leaves the trigger. If the hint is long, or if it matters, it is not a tooltip. A field's own hint sits under the control permanently and is almost always the better answer.

The bubble also cannot be dismissed while the trigger stays hovered or focused: WCAG 1.4.13 asks for that, and a tooltip with no script has no way to offer it. This is a known limit of a pure-CSS tooltip, not an oversight, and it is another reason to keep the text short and never essential.
