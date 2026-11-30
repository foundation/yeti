## When to use it

A person's picture, or their initials when there is no picture: beside a comment, in a list of people, in a header's account menu.

## How it works

A square box as tall as a control, with a round corner by default. It uses the button's height formula, so an avatar and a button of the same `data-size` line up in a row. A picture inside it fills the box and is cropped, not stretched.

```html demo sm
<p>
	<span class="avatar"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%23789'/%3E%3C/svg%3E" alt="Ana Ruiz"></span>
	<span class="avatar" role="img" aria-label="Joe Workman">JW</span>
</p>
```

Initials sit one step smaller than the size's text, in strong weight, on the variant's tint with the variant's text color, as a medium badge is. Keep them to two or three letters.

```html demo sm
<p>
	<span class="avatar" data-size="sm" role="img" aria-label="Ana Ruiz">AR</span>
	<span class="avatar" role="img" aria-label="Joe Workman">JW</span>
	<span class="avatar" data-size="lg" data-variant="secondary" role="img" aria-label="Sam Lee">SL</span>
</p>
```

`--yeti-avatar-radius` sets the corner. It starts as `--yeti-radius-full`, so a theme that zeroes the full radius gets square avatars with no change. Set the token for a rounded square.

## An account menu

An avatar beside a word in a trigger. The name is visible, so the avatar is decoration. Inside a button the avatar sizes to the line of text, not the control, so the button is as tall as one without it.

```html demo
<div class="dropdown">
	<button class="button" type="button" popovertarget="avatar-menu" data-emphasis="low">
		<span class="avatar" aria-hidden="true">JW</span>
		Account
	</button>
	<ul id="avatar-menu" popover role="list">
		<li><a href="#">Profile</a></li>
		<li><button type="button">Sign out</button></li>
	</ul>
</div>
```

## Accessibility

A picture's `alt` is the person's name. Initials need `role="img"` and an `aria-label` with the name, or a screen reader spells out the letters. Next to the visible name an avatar is decoration: use `alt=""`, or `aria-hidden="true"` on initials. Initials meet AA in both schemes. In forced colors the avatar gets a border in the text color, so it stays a shape.
