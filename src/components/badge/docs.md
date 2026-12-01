## When to use it

A word or a number that labels something else: a status beside a title, a count on a tab, a version next to a heading. It sits in the line of text and takes the hue that means the state.

## How it works

An inline box one step smaller than the text around it, with a pill corner by default. `data-emphasis="medium"`, the default, is a subtle tint of the hue with the hue's darker text, quiet enough to repeat down a list. `high` fills the badge for the one state that must stand out; `low` is the text alone.

```html demo sm
<h3>Release notes <span class="badge" data-emphasis="high">New</span></h3>
```

On a painted band use `data-variant="black"` or `"white"`, the two constants, which read the same in both schemes.

```html demo sm
<div class="box" data-paint="primary">Build status <span class="badge" data-variant="white">Passing</span></div>
```

An icon before the text is sized to it.

```html demo sm
<p><span class="badge" data-variant="success"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="5"/></svg> Online</span></p>
```

## Chips

A badge that is a link, a button or a label is a chip: a tag, a filter, a chosen value. It takes one step more of the hue on hover.

A filter that turns on and off is a `button` with `aria-pressed`, or a `label` holding a checkbox when the choice is part of a form. Selected, it is filled with the hue, as a pressed button is. A `label` with a radio picks one of a set.

```html demo sm
<p class="cluster" data-gap="xs">
	<button class="badge" type="button" aria-pressed="true">Design</button>
	<button class="badge" type="button" aria-pressed="false">Engineering</button>
	<label class="badge"><input type="checkbox" name="team" value="sales"> Sales</label>
</p>
```

A `button` with `data-close` at the end is a remove button. It draws a small round ×, and a pointer can hit it anywhere within 24px. Yeti does not remove the badge: your script does, since removing a tag or a filter changes data the page owns.

```html demo sm
<p class="cluster" data-gap="xs">
	<span class="badge">Design <button type="button" data-close aria-label="Remove Design">×</button></span>
	<span class="badge" data-variant="secondary">Research <button type="button" data-close aria-label="Remove Research">×</button></span>
</p>
```

A disabled chip, `disabled` on a button or on a label's input, is dimmed and does not change on hover.

## Accessibility

Color is decoration here; the word is the meaning, so "Live" and "Draft" work with no color at all. A count beside a button or a tab is read as separate text, which is rarely what you want; put it into the control's `aria-label` instead. Text over every tint meets AA in both schemes.

A chip's state is announced from `aria-pressed` or from its checkbox, never from its fill. A remove button needs an `aria-label` that names what it removes, such as "Remove Design", since a bare × reads as "times". When your script removes the badge, move focus to the next chip, or to the field that adds them, so focus is not lost with the button.
