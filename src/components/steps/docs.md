## When to use it

A process with a place in it: a checkout, an onboarding, a form split over several pages. The visitor sees how many steps there are, which ones are behind them, and which one they are on. A history with no "you are here", such as a changelog, is a `timeline`.

## How it works

An `ol` with one `li` per step. Put `aria-current="step"` on the current step, and the list draws the rest from it: the steps before it are done, the steps after it are upcoming. You never mark a step done by hand. With no `aria-current`, every step is upcoming. To show a finished process, mark its last step current.

Each step has a numbered marker. A done marker shows a check instead of its number. Done and current markers are filled with the variant, and upcoming markers are an outline. A rail joins the markers: the part between done steps takes the variant, and the rest is the border color.

```html demo sm
<ol class="steps" role="list" aria-label="Checkout">
	<li><a href="#">Cart</a></li>
	<li aria-current="step">Delivery</li>
	<li>Payment</li>
	<li>Review</li>
</ol>
```

A step holds text or a link. A link on a done step lets the visitor go back to it.

The list is a row when it is wide enough and a column below that, by its own width, not the screen's. `data-threshold` sets the switch and defaults to `sm`. With more than four steps, or with long labels, raise `data-threshold`, so the row does not squeeze its labels. In a column, each label sits beside its marker. The demo below switches at `lg`: drag its frame narrower and the steps stack.

```html demo sm
<ol class="steps" role="list" aria-label="Account setup" data-threshold="lg" data-variant="success">
	<li>Account</li>
	<li>Profile</li>
	<li aria-current="step">Team</li>
	<li>Billing</li>
</ol>
```

`data-orientation` fixes the direction at any width, and `data-threshold` no longer applies. `vertical` keeps a column, such as in a sidebar beside a long form. `horizontal` keeps a row, so keep its labels short.

```html demo sm
<ol class="steps" role="list" aria-label="Onboarding" data-orientation="vertical">
	<li>Create your account</li>
	<li aria-current="step">Invite your team</li>
	<li>Connect a project</li>
</ol>
```

`data-variant` picks the hue of the done and current markers and defaults to `primary`. `data-size` sets the text, and the markers scale with it.

## Accessibility

Put `role="list"` on the `ol`, and an `aria-label` that names the process. The current step is announced by its `aria-current`. The numbers and the checks are decoration: they are drawn with empty alternative text, so they never become part of a step's name.

The finished steps are only drawn as finished. Where a visitor must also hear which steps are done, add the word with the `visually-hidden` utility:

```html
<ol class="steps" role="list" aria-label="Checkout">
	<li><a href="#">Cart</a> <span class="visually-hidden">(completed)</span></li>
	<li aria-current="step">Delivery</li>
	<li>Payment</li>
</ol>
```
