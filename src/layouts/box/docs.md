## When to use it

A box is the thing to reach for when content needs breathing room from its edges: a card body, a callout, a panel in a sidebar. Combine it with a stack inside for the spacing between its children, and with `data-paint` or `data-border` to make it something you can see.

## How it works

`padding` on all four sides from `data-gap`, a border of `--yeti-border-width` in `--yeti-color-border` when `data-border` is present (the marker works on any element, not only a box), and a fill from `data-paint`. Nothing else. Unlike the spacing layouts, a box does not reset its children's margins, so paragraphs inside it keep their prose rhythm.

For a panel, `data-paint` takes the three surfaces of the page. `raised` is a step above the page and is what a panel usually wants; `sunken` is a step below, for a well that content sits in; `base` is the page's own surface, for a panel inside a sunken area that should not change tone. Without a fill a box is transparent and only its padding does anything, which is right when the thing behind it is already a surface. Every fill sets the text that reads on it as well, so a box's words read wherever it sits, and `color-scheme` on the box is all a band that stays dark needs.

`data-gap-inline` and `data-gap-block` pad one axis over whatever `data-gap` set, so a band that is wide at the sides and ordinary top and bottom is `data-gap-inline="xl"` and nothing else. They take the same words as `data-gap`, fluid pairs included. This is the whole of Yeti's padding utility: any element becomes a box with the class, and the box says how much.

There is no corner radius, on purpose. A box is square. A rounded panel that lifts off the page is a `card`, and the two should not blur into each other.

```html
<div class="box" data-paint="raised" data-border>
	<div class="stack" data-gap="sm">
		<h3>Title</h3>
		<p>Body</p>
	</div>
</div>
```

## Painting anything

`data-paint` works on any element, not only a box, and takes more than the surfaces: a hue at one of four shades, `subtle`, `soft`, the base and `strong`, as in `primary-subtle` or `alert`, or at one of eleven tones, `primary-0` to `primary-100`; one of three constants; or a step of a greyscale that flips with the scheme. Each sets the text that reads on it, and `data-text` colors the words alone. The surfaces are the page's roles, so a theme that changes its surfaces changes them too; the rest are colors by name. [Painting an element](guides/color.md#painting-an-element), in the color guide, shows every value and the rule for the text on each.

## Why this name

There is no plainer word for a padded rectangle. Foundation 6's Callout was a styled box with a color scheme; the plain one had no name.
