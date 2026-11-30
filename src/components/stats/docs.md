## When to use it

A few figures, each with its label: a dashboard row, a "by the numbers" band. Use it when the reader should take in several numbers at a glance.

## How it works

A `dl` with one `div` per stat. The `dt` is the label, small and in the muted text color, and it comes first in the source and first on screen. The first `dd` is the value: large, with tight leading, tabular figures and a strong weight, so a column of them lines up. Any further `dd` is a note in the label's size, and a `badge` inside it works for a trend.

```html demo sm
<dl class="stats">
	<div>
		<dt>Out now</dt>
		<dd>8</dd>
		<dd>+1 on last Saturday</dd>
	</div>
	<div>
		<dt>Orders</dt>
		<dd>1,284</dd>
		<dd><span class="badge" data-variant="success">+12%</span></dd>
	</div>
	<div>
		<dt>Refunds</dt>
		<dd>17</dd>
	</div>
</dl>
```

The stats wrap into columns at least `data-min` wide, the attribute `grid` uses. It defaults to `xs`. `data-gap` sets the space between them and defaults to `md`. `data-min="none"` puts one stat on each row.

`data-size` sets the value: `sm`, `md` (the default) and `lg` use the `xl`, `2xl` and `3xl` text steps.

A `stats` has no surface of its own. Put it in a `box` or a `card` for a panel.

```html demo sm
<div class="box" data-surface="raised">
	<dl class="stats" data-size="lg" data-min="sm">
		<div>
			<dt>Visitors</dt>
			<dd>48,210</dd>
		</div>
		<div>
			<dt>Signups</dt>
			<dd>1,904</dd>
			<dd><span class="badge" data-variant="success">+8%</span></dd>
		</div>
	</dl>
</div>
```

## Accessibility

The `dt` names the value, so a screen reader announces the label with its figure. Keep the label first in the source, and write it so it still makes sense on its own. A value needs its label: do not use `stats` for a single large number with nothing beside it.
